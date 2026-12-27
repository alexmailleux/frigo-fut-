import {
  readLibraryCache, writeLibraryCache, refreshLibrary, replaceLibraryRecipe,
  splitWeekSelections, shouldRecheckLibrary, recheckLibrary,
} from './library-logic.js';
import {
  normalizeKey,
  scaledQty,
  categorizeIngredient,
  roundForBuying,
  formatQty,
  uid,
  DISCRETE_UNITS,
} from './utils.js';
import Fuse from 'fuse.js';
import { createStore, loadSortPrefs, saveSortPrefs, loadFoldPrefs, saveFoldPrefs } from './store.js';
import { cleanFoldPrefs, toggleFolded, isRayonOpen, foldedAbove } from './repli-logic.js';
import { sortRecipes, sortGroups, cleanSortPrefs } from './tri-logic.js';
import { rayonOf, suggestIngredients, canonicalName, unitOptionsFor, defaultUnitFor, isNewIngredient, recipeHasIngredient, normText, resolveIngredient, isKnownRecipeName, registerCustomIngredients, RAYONS, GENERIC_UNITS } from './ingredients-ref.js';
import { normalizeRecipe, aggregateRecipeLines, isBasicLine, namesOverlap, nextServings, harmonizeServings, BASE_MIN, BASE_MAX, cleanDefaultServings, initialServings, HOUSEHOLD_SERVINGS_MAX } from './recipe-lines.js';
import { parseOptionalQty, chooseUnit, editUnitOptions, resolvePurchase, baseUnit, mergeShoppingLines, splitEditedTotal, returnEntry, needsToResurface, rebuyDefaults, linesFor } from './courses-logic.js';
import { searchGroups, missingBasics } from './search-logic.js';
import { swapLines, applySwaps, setSwap, clearSwap, swapDefaults, countSwaps } from './swap-logic.js';
import { benefitsFor } from './benefits-logic.js';
import { toBase, stockKey, packFor, mergeFridge, subtractionPlan } from './units-logic.js';
import { freshness, checkBeforeShopping, daysBeforeAutoCook, isDue, autoCookCutoff, recipeUsage, ideaUsage, deductionPlan } from './frigo-logic.js';
import { PERIODS, DEFAULT_PERIOD, periodRange, inRange, statsByRef, latestEntry, ranking, distinctRecipes, breakdown, formatCookDate, forgottenRecipes } from './cooked-logic.js';
import { seasonInfo, rankSuggestions, fillSlots, recipeSeasons, matchesSeasonFilter, SEASON_FILTERS } from './suggest-logic.js';
import { buildBackup, backupFileName, householdRecipes, recipesToText, librarySqlBackup } from './backup-logic.js';
import { addedNames, stillInList, createNotifier } from './push-logic.js';
import { pushSupported, pushState, enablePush, disablePush, resyncPush, currentSubscription } from './push-client.js';
import { FRIDGE_TEMPLATES, MAX_IDEAS, templateFitKey, ideasData, ideasComputed, ideasMethods, ideaContributions } from './fridge-ideas.js';

const EMOJI_CHOICES = ["🍽️","🍜","🍝","🍛","🥘","🥗","🌮","🌯","🍲","🥙","🍳","🍕","🥩","🐟","🍚","🥑"];
const PREP_SLIDER_MAX = 90;

// Listes de référence : à quelle catégorie appartient chaque tag connu.
// Elles sont ensuite filtrées pour n'afficher que ceux réellement utilisés
// (voir proteinOptions / originOptions / mealTypeOptions plus bas).
const PROTEIN_TAGS = [
  "Poulet", "Bœuf", "Porc", "Agneau", "Veau", "Canard", "Poisson",
  "Fruits de mer", "Gibier", "Végétarien"
];
const MEALTYPE_TAGS = [
  "Plat principal", "Entrée", "Soupe", "Accompagnement", "Dessert"
];
const ORIGIN_TAGS = [
  "Française", "Asiatique", "Italienne", "Moyen-Orient", "Thaï",
  "Américain", "Nord-Africaine", "Fusion", "Indienne", "Japonaise",
  "Grecque", "Sud-Américaine", "Libanais", "Orientale", "Indonésien",
  "Chinoise", "Coréenne", "Africaine", "Mexicain", "Arménien", "Créole",
  "Belge", "Europe du Nord"
];

const app = Vue.createApp({
  data() {
    return {
      ...ideasData(),
      booted: false,
      store: null,
      storeMode: "local", // 'local' | 'supabase'

      // auth
      session: null,
      authMode: "login",
      authForm: { email: "", password: "", firstName: "", lastName: "", birthdate: "" },
      authError: "",
      authLoading: false,

      // profile
      profile: null,
      profileForm: { firstName: "", lastName: "", email: "", birthdate: "" },

      // family
      family: null,
      familyMembers: [],
      familyNameInput: "",
      joinCodeInput: "",
      familyError: "",

      // navigation
      activeTab: "recettes",
      showOnlyMine: false,
      showFridgeOnly: false,
      showNeverCooked: false,
      seasonFilter: null,      // null | 'now' | 'printemps' | 'ete' | 'automne' | 'hiver' | 'annee'
      videFrigoOpen: true,
      forgottenOpen: true,    // ruban « À refaire ? » (v0.5.5)
      // v0.8 : suggestions de la semaine (onglet Ma semaine)
      hiddenSuggestions: [],  // recettes « Ne plus proposer » (partagé par le foyer)
      seenSuggestions: [],    // déjà montrées : « Autres idées » ne les repropose pas
      pinnedSuggestions: [],  // places figées après ➕ ou 👎, pour que la liste ne bouge pas
      addedSuggestions: [],   // ajoutées depuis la page affichée : elles y restent, cochées
      openTemplateId: null,
      recipeSearchQuery: "",
      recipeNameFocused: false,
      selectedProteins: [],
      selectedOrigins: [],
      selectedMealTypes: [],
      selectedTags: [],
      proteinMatchMode: "any", // 'any' = OU | 'all' = ET
      originMatchMode: "any",
      mealTypeMatchMode: "any",
      tagsMatchMode: "any",
      filtersOpen: false,
      sortBy: cleanSortPrefs(loadSortPrefs()).recipes.by, // null | 'name' | 'duration' | 'difficulty'
      sortDir: cleanSortPrefs(loadSortPrefs()).recipes.dir, // 'asc' | 'desc'
      coursesSortDir: cleanSortPrefs(loadSortPrefs()).courses,
      frigoSortDir: cleanSortPrefs(loadSortPrefs()).frigo,
      prepMinMinutes: 0,
      prepMaxMinutes: 90,
      ingredientFilterList: [],
      ingredientInput: "",
      ingredientInputFocused: false,
      ingredientMatchMode: "any", // 'any' = au moins un | 'all' = tous
      openDropdown: null, // 'protein' | 'origin' | 'mealtype' | 'tags' | 'sort' | 'season' | null

      // recettes
      customRecipes: [],
      recipeOverrides: {},
      // v0.6 : bibliothèque chargée depuis Supabase (copie locale pour le hors-ligne)
      libraryRecipes: [],
      libraryStamp: null,
      libraryStatus: "loading", // loading | fresh | cache | offline | unavailable
      favoriteRecipeIds: [],
      weekSelections: [], // [{recipeId, servings}]
      openRecipeId: null,
      modalServings: 2,
      swapForm: null,   // fenêtre « Remplacer un ingrédient » de la fiche
      editingRecipeId: null,

      // shopping list state
      overrides: { removed: [], manual: [] },
      fridgeRaw: {}, // lignes du Frigo telles qu'en base
      newItemName: "",
      newItemQty: "",
      newItemUnit: "pièce",
      editNameFocused: false,
      pendingRemoveItem: null,
      foldedRayons: cleanFoldPrefs(loadFoldPrefs()), // rayons repliés (Courses, Frigo), mémorisés sur l'appareil
      coursesQuery: "", // recherche d'un ingrédient dans les Courses
      fridgeQuery: "",  // idem dans le Frigo
      rebuy: null,      // fenêtre 🛒 Racheter du Frigo
      quantityOverrides: {},
      qtyEditItem: null,
      qtyEditInput: "",
      manualEditItem: null,
      manualEditForm: { name: "", qty: "", unit: "" },
      fridgeEditItem: null,
      fridgeEditForm: { name: "", qty: "", unit: "" },
      newFridgeItemName: "",
      newFridgeItemQty: "",
      newFridgeItemUnit: "g",
      customIngredients: [],
      classifyModal: null,
      rayonOptions: RAYONS,
      genericUnits: GENERIC_UNITS,
      fridgeNameFocused: false,
      extraNameFocused: false,
      newItemFocused: false,

      // add/import recipe modal
      recipeFormModalOpen: false,
      recipeFormMode: "choice", // 'choice' | 'import' | 'manual'
      importUrl: "",
      importLoading: false,
      importError: "",
      recipeForm: null,
      activeIngredientRowIndex: null,
      recipeTagInput: "",
      recipeTagInputFocused: false,

      // popularité & statistiques (v0.5.4)
      cookedLog: [],          // [{ id, kind: 'recipe'|'idea', refId, cookedAt }]
      accountTab: "stats",    // 'stats' | 'profil' | 'ingredients'
      householdSettings: { defaultServings: null }, // réglages du foyer (v0.5.5)
      householdServingsOptions: Array.from({ length: HOUSEHOLD_SERVINGS_MAX }, (_, i) => i + 1),
      statsPeriod: DEFAULT_PERIOD,
      statsCustomStart: "",
      statsCustomEnd: "",
      statsShowAllRecipes: false,
      pendingUncook: null,    // { kind, refId, entry, title }
      periodOptions: PERIODS,

      // notifications (v0.9)
      pushStatus: "unsupported", // 'unsupported' | 'denied' | 'off' | 'on'
      pushBusy: false,
      isBrave: !!navigator.brave, // Brave demande un réglage de plus pour recevoir les notifications

      toastMessage: "",
      _toastTimer: null,
      _unsubscribe: null
    };
  },

  computed: {
    ...ideasComputed,
    initials() {
      if (!this.profile) return "?";
      const a = (this.profile.first_name || "?")[0] || "";
      const b = (this.profile.last_name || "")[0] || "";
      return (a + b).toUpperCase();
    },
    profileAge() {
      if (!this.profile || !this.profile.birthdate) return null;
      const b = new Date(this.profile.birthdate);
      if (isNaN(b.getTime())) return null;
      const now = new Date();
      let age = now.getFullYear() - b.getFullYear();
      const m = now.getMonth() - b.getMonth();
      if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--;
      return age;
    },

    allRecipes() {
      void this.customIngredients; // les noms unifiés dépendent du référentiel complété
      const base = this.libraryRecipes.map(r => {
        const ov = this.recipeOverrides[r.id];
        return ov ? { ...r, ...ov, id: r.id, isCustom: false, hasOverride: true } : r;
      });
      // v0.5.3 : point de passage unique, un seul nom par ingrédient (libellé d'origine dans `label`)
      return [...base, ...this.customRecipes].map(normalizeRecipe);
    },
    prepSliderMax() { return PREP_SLIDER_MAX; },
    baseMin() { return BASE_MIN; },
    baseMax() { return BASE_MAX; },
    allTagsLibrary() {
      const set = new Set();
      this.allRecipes.forEach(r => (r.tags || []).forEach(t => set.add(t)));
      return [...set].sort((a, b) => a.localeCompare(b, "fr"));
    },
    // Chaque liste d'options : uniquement les tags réellement utilisés
    // (ceux qui n'ont plus aucune recette disparaissent du filtre), avec
    // les valeurs déjà sélectionnées remontées en haut de la liste.
    proteinOptions() { return this.sortSelectedFirst(PROTEIN_TAGS.filter(t => this.allTagsLibrary.includes(t)), this.selectedProteins); },
    mealTypeOptions() { return this.sortSelectedFirst(MEALTYPE_TAGS.filter(t => this.allTagsLibrary.includes(t)), this.selectedMealTypes); },
    originOptions() { return this.sortSelectedFirst(ORIGIN_TAGS.filter(t => this.allTagsLibrary.includes(t)), this.selectedOrigins); },
    // "Tags" : tout ce qui n'est pas déjà couvert par une catégorie dédiée.
    otherTagOptions() {
      const used = new Set([...PROTEIN_TAGS, ...MEALTYPE_TAGS, ...ORIGIN_TAGS]);
      return this.sortSelectedFirst(this.allTagsLibrary.filter(t => !used.has(t)), this.selectedTags);
    },
    // Résumé de toutes les sélections actives, tous filtres confondus,
    // pour l'affichage en chips retirables d'un coup d'œil.
    activeFilterChips() {
      const chips = [];
      this.selectedProteins.forEach(v => chips.push({ value: v, list: "selectedProteins" }));
      this.selectedOrigins.forEach(v => chips.push({ value: v, list: "selectedOrigins" }));
      this.selectedMealTypes.forEach(v => chips.push({ value: v, list: "selectedMealTypes" }));
      this.selectedTags.forEach(v => chips.push({ value: v, list: "selectedTags" }));
      return chips;
    },
    allIngredientNames() {
      const set = new Set();
      this.allRecipes.forEach(r => r.ingredients.forEach(i => set.add(i.name)));
      return [...set].sort((a, b) => a.localeCompare(b, "fr"));
    },
    recipeTagSuggestions() {
      if (!this.recipeForm) return [];
      const q = this.recipeTagInput.trim().toLowerCase();
      if (!q) return [];
      return this.allTagsLibrary
        .filter(t => t.toLowerCase().includes(q) && !this.recipeForm.tags.includes(t))
        .slice(0, 8);
    },
    ingredientSuggestions() {
      const q = this.ingredientInput.trim();
      if (!q) return [];
      return suggestIngredients(q, 10).filter(n => !this.ingredientFilterList.includes(n)).slice(0, 20);
    },
    recipeNameSuggestions() {
      const raw = this.recipeSearchQuery.trim();
      const q = normText(raw);
      if (!q) return [];
      const titles = this.allRecipes.map(r => r.title);
      if (titles.some(t => normText(t) === q)) return [];
      const direct = titles.filter(t => normText(t).includes(q));
      if (direct.length) return direct.slice(0, 6);
      const fuse = new Fuse(titles, { threshold: 0.35, ignoreLocation: true, minMatchCharLength: 3 });
      return fuse.search(raw, { limit: 6 }).map(x => x.item);
    },
    filtersButtonCount() {
      return this.activeFilterChips.length + (this.prepMinMinutes > 0 || this.prepMaxMinutes < PREP_SLIDER_MAX ? 1 : 0);
    },
    prepRangeStyle() {
      const left = (this.prepMinMinutes / PREP_SLIDER_MAX) * 100;
      const right = 100 - (this.prepMaxMinutes / PREP_SLIDER_MAX) * 100;
      return { left: left + "%", right: right + "%" };
    },
    activeAdvancedFilterCount() {
      let n = 0;
      if (this.prepMinMinutes > 0 || this.prepMaxMinutes < PREP_SLIDER_MAX) n++;
      if (this.ingredientFilterList.length) n++;
      return n;
    },
    hasActiveFilters() {
      return this.showOnlyMine || this.showFridgeOnly || this.showNeverCooked || !!this.seasonFilter || !!this.recipeSearchQuery.trim() || this.activeFilterChips.length > 0 ||
        this.prepMinMinutes > 0 || this.prepMaxMinutes < PREP_SLIDER_MAX || this.ingredientFilterList.length > 0;
    },
    // Table [recipeId -> nombre d'ingrédients du Frigo utilisés], pour le
    // filtre "Frigo" de l'onglet Recettes et pour le tri associé.
    fridgeMatchCounts() {
      const map = {};
      if (!this.fridgeItemsList.length) return map;
      const fridgeNames = this.fridgeItemsList.map(i => i.name);
      for (const recipe of this.allRecipes) {
        let count = 0;
        for (const fn of fridgeNames) {
          const hit = recipe.ingredients.some(ing => namesOverlap(fn, ing.name));
          if (hit) count++;
        }
        if (count > 0) map[recipe.id] = count;
      }
      return map;
    },
    filteredRecipes() {
      let list = this.showOnlyMine ? this.customRecipes : this.allRecipes;

      const q = normText(this.recipeSearchQuery);
      if (q) {
        // Recherche par nom : sous-chaîne sans accents d'abord, sinon recherche tolérante aux fautes.
        const direct = list.filter(r => normText(r.title).includes(q));
        if (direct.length) list = direct;
        else {
          const fuse = new Fuse(list, { keys: ["title"], threshold: 0.35, ignoreLocation: true, minMatchCharLength: 3 });
          list = fuse.search(this.recipeSearchQuery.trim()).map(x => x.item);
        }
      }

      if (this.showFridgeOnly) {
        list = list.filter(r => this.fridgeMatchCounts[r.id] > 0);
      }
      if (this.showNeverCooked) {
        list = list.filter(r => !this.recipeCookStats[r.id]);
      }
      if (this.seasonFilter) {
        list = list.filter(r => matchesSeasonFilter(this.seasonFilter, this.seasonsByRecipe[r.id], this.seasonByRecipe[r.id]));
      }

      // Chaque catégorie a son propre opérateur (ET/OU), réglable par l'utilisateur.
      const categoryFilters = [
        [this.selectedProteins, this.proteinMatchMode],
        [this.selectedOrigins, this.originMatchMode],
        [this.selectedMealTypes, this.mealTypeMatchMode],
        [this.selectedTags, this.tagsMatchMode]
      ];
      for (const [selected, mode] of categoryFilters) {
        if (selected.length) {
          list = list.filter(r => {
            const tags = r.tags || [];
            return mode === "all" ? selected.every(t => tags.includes(t)) : selected.some(t => tags.includes(t));
          });
        }
      }

      if (this.prepMinMinutes > 0 || this.prepMaxMinutes < PREP_SLIDER_MAX) {
        list = list.filter(r => {
          const p = r.prepMinutes || 0;
          return p >= this.prepMinMinutes && p <= this.prepMaxMinutes;
        });
      }
      if (this.ingredientFilterList.length) {
        const queries = this.ingredientFilterList;
        list = list.filter(r => {
          const matches = queries.map(iq => recipeHasIngredient(r.ingredients, iq));
          return this.ingredientMatchMode === "all" ? matches.every(Boolean) : matches.some(Boolean);
        });
      }

      // Favoris en haut ; avec le filtre Frigo, puis le plus d'ingrédients du Frigo ; puis le tri choisi.
      return sortRecipes(list, {
        by: this.sortBy,
        dir: this.sortDir,
        fridgeCounts: this.showFridgeOnly ? this.fridgeMatchCounts : null,
        favorites: this.favoriteRecipeIds,
        cookStats: this.recipeCookStats,
        seasonShares: this.seasonShares
      });
    },
    openRecipe_() {
      return this.openRecipeId ? this.recipeById(this.openRecipeId) : null;
    },
    openSelection() {
      return this.weekSelections.find(s => s.recipeId === this.openRecipeId) || null;
    },
    openSwapCount() { return countSwaps(this.openRecipe_, this.openSelection?.swaps); },
    // Rubrique « Bienfaits » : suit les remplacements de la semaine (un ingrédient retiré emporte le sien).
    openBenefits() {
      void this.customIngredients;
      return benefitsFor(applySwaps(this.openRecipe_, this.openSelection?.swaps));
    },
    // Toutes les lignes de la fiche, avec le remplacement de cette semaine s'il y en a un.
    scaledIngredientsForModal() {
      if (!this.openRecipe_) return [];
      void this.customIngredients; // le nom d'un remplaçant dépend du référentiel complété
      const base = this.openRecipe_.baseServings;
      return swapLines(this.openRecipe_, this.openSelection?.swaps).map(({ i, original, ing, swap }) => {
        const shown = ing || original;
        return {
          i,
          name: shown.name,
          label: shown.label,
          unit: shown.unit,
          isStaple: isBasicLine(shown.label, shown.unit),
          qty: scaledQty(shown, this.modalServings, base),
          removed: !ing,
          swapped: !!swap,
          from: original.label
        };
      });
    },
    // Même liste, annotée avec ce qui est déjà disponible au Frigo :
    // correspondance exacte (même nom+unité, quantité comparable) en
    // priorité, sinon correspondance approximative par nom (unité
    // différente ou libellé légèrement différent).
    modalIngredientsWithFridge() {
      return this.scaledIngredientsForModal.map(ing => {
        if (ing.isStaple || ing.removed) return { ...ing, hasFridge: false };
        const exact = this.fridgeItems[stockKey(ing.name, ing.unit)];
        const needed = toBase(ing.name, ing.unit, ing.qty).qty;
        if (exact) {
          return {
            ...ing, hasFridge: true, fridgeExact: true,
            fridgeQty: exact.qty, fridgeUnit: exact.unit,
            covered: needed != null && exact.qty >= needed - 0.005
          };
        }
        const fuzzy = this.fridgeItemsList.find(f => namesOverlap(f.name, ing.name));
        if (fuzzy) {
          return { ...ing, hasFridge: true, fridgeExact: false, fridgeQty: fuzzy.qty, fridgeUnit: fuzzy.unit, covered: false };
        }
        return { ...ing, hasFridge: false };
      });
    },

    aggregatedIngredients() {
      void this.customIngredients; // les noms et les basiques dépendent du référentiel complété
      const selections = this.weekSelections
        .map(sel => ({ recipe: applySwaps(this.recipeById(sel.recipeId), sel.swaps), servings: sel.servings }))
        .filter(sel => sel.recipe);
      const needs = aggregateRecipeLines(selections);
      // une idée s'ajoute à la ligne « à acheter », jamais à une ligne basique
      const map = {};
      for (const n of needs) if (!n.isStaple) map[n.key] = n;
      // Idées vide-frigo de la semaine : seul ce qui dépasse le Frigo finira
      // dans la liste (la soustraction du stock est faite dans shoppingListRaw).
      for (const c of ideaContributions(this.weekIdeas)) {
        if (!map[c.key]) {
          map[c.key] = {
            key: c.key, name: c.name, unit: c.unit,
            totalQty: 0, isAuGout: false, isStaple: false, sources: []
          };
        }
        map[c.key].totalQty += c.qty;
        if (!map[c.key].sources.some(s => s.recipeId === c.source.recipeId)) {
          map[c.key].sources.push(c.source);
        }
      }
      return [...needs.filter(n => n.isStaple), ...Object.values(map)];
    },
    // Soustrait d'abord le stock réel du Frigo du besoin total des recettes ;
    // seul ce qui manque réellement est proposé à l'achat. Si le Frigo
    // couvre déjà tout le besoin, l'article disparaît de la liste.
    shoppingListRaw() {
      return this.aggregatedIngredients
        .filter(i => !i.isStaple)
        .map(i => {
          if (i.isAuGout) {
            return { ...i, buyQty: null, isOverridden: false };
          }
          const override = this.quantityOverrides[i.key];
          if (override && override.qty >= 0) {
            // Quantité fixée à la main par l'utilisateur : on la respecte
            // telle quelle, sans recalcul par rapport au stock du Frigo.
            const buyQty = Math.round(override.qty * 100) / 100;
            return { ...i, buyQty, isOverridden: true };
          }
          const fridgeQty = this.fridgeItems[i.key] ? this.fridgeItems[i.key].qty : 0;
          const needed = Math.round((i.totalQty - fridgeQty) * 100) / 100;
          if (needed <= 0) return null; // déjà couvert par le Frigo
          const buyQty = DISCRETE_UNITS.has(i.unit) ? roundForBuying(needed, i.unit) : needed;
          return { ...i, buyQty, isOverridden: false };
        })
        .filter(Boolean);
    },
    // v0.10 : ce que la liste ne demande pas parce que ce serait déjà au Frigo.
    checkItems() {
      void this.customIngredients;
      return checkBeforeShopping(this.aggregatedIngredients, this.fridgeItems, this.quantityOverrides);
    },
    // v0.10 : plats déduits tout seuls, tant que personne n'a répondu à « Cuisiné ? ».
    autoCooked() {
      return this.cookedLog.filter(e => e.autoUndo).map(e => {
        if (e.kind === "idea") return { id: e.id, title: this.ideaTitle({ templateId: e.refId }) };
        return { id: e.id, title: this.recipeById(e.refId)?.title || "une recette" };
      });
    },
    shoppingList() {
      const removed = new Set(this.overrides.removed);
      const derived = this.shoppingListRaw.filter(i => !removed.has(i.key));
      void this.customIngredients; // le rapprochement des noms dépend du référentiel complété
      // v0.5.3 : une seule ligne par ingrédient + unité, les ajouts à la main s'additionnent.
      return mergeShoppingLines(derived, this.overrides.manual)
        .map(l => ({ ...l, pack: l.isAuGout ? null : packFor(l.name, l.unit, l.buyQty) }));
    },
    shoppingListGrouped() {
      void this.customIngredients; // se recalcule quand un ingrédient est ajouté
      const order = ["Fruits & légumes", "Viandes & poissons", "Produits laitiers & œufs", "Épicerie & féculents", "Autres"];
      const groups = {};
      for (const item of this.shoppingList) {
        const cat = rayonOf(item.name) || categorizeIngredient(item.name);
        (groups[cat] = groups[cat] || []).push(item);
      }
      // Sert à l'écran et au texte partagé.
      return sortGroups(order.filter(c => groups[c] && groups[c].length).map(c => ({ name: c, items: groups[c] })), this.coursesSortDir);
    },
    // Recherche : filtre l'affichage seulement (le partage de la liste reste complet).
    coursesShown() {
      void this.customIngredients;
      return searchGroups(this.shoppingListGrouped, this.coursesQuery);
    },
    coursesBasics() { return missingBasics(this.staplesList, this.coursesShown, this.coursesQuery); },
    fridgeShown() {
      void this.customIngredients;
      return searchGroups(this.fridgeDisplayGrouped, this.fridgeQuery);
    },
    fridgeBasics() { return missingBasics(this.staplesList, this.fridgeShown, this.fridgeQuery); },
    // Ce que la liste de courses contient déjà pour l'article qu'on rachète.
    rebuyListed() {
      if (!this.rebuy) return "";
      return linesFor(this.shoppingList, this.rebuy.name).map(line => this.lineQtyText(line)).join(" + ");
    },
    // v0.7 : Frigo affiché et calculé, une ligne par ingrédient dans son unité de calcul.
    fridgeItems() {
      void this.customIngredients;
      return mergeFridge(this.fridgeRaw);
    },
    staplesList() {
      return this.aggregatedIngredients.filter(i => i.isStaple);
    },
    // Stock réel du Frigo, tel qu'affiché dans l'onglet Frigo.
    fridgeItemsList() {
      return Object.values(this.fridgeItems).sort((a, b) => a.name.localeCompare(b.name, "fr"));
    },
    fridgeGrouped() {
      void this.customIngredients; // se recalcule quand un ingrédient est ajouté
      const order = ["Fruits & légumes", "Viandes & poissons", "Produits laitiers & œufs", "Épicerie & féculents", "Autres"];
      const groups = {};
      for (const item of this.fridgeItemsList) {
        const cat = rayonOf(item.name) || categorizeIngredient(item.name);
        (groups[cat] = groups[cat] || []).push(item);
      }
      return order.filter(c => groups[c] && groups[c].length).map(c => ({ name: c, items: groups[c] }));
    },
    // Affichage de l'onglet Frigo seulement : la fenêtre vide-frigo garde fridgeGrouped.
    fridgeDisplayGrouped() {
      return sortGroups(this.fridgeGrouped, this.frigoSortDir);
    },
    // Filet de sécurité : des idées improvisées toujours pertinentes,
    // choisies selon les rayons réellement présents au Frigo. Sert de
    // complément quand peu de vraies recettes matchent bien.
    fridgeTemplateSuggestions() {
      void this.customIngredients; // se recalcule quand un ingrédient est ajouté
      if (!this.fridgeItemsList.length) return [];
      // v0.5.2 : on compte les TYPES d'ingrédients utiles au gabarit (et non plus les rayons entiers)
      const usable = this.fridgeItemsList.filter(i => !isBasicLine(i.name, i.unit));
      return FRIDGE_TEMPLATES
        .map(tpl => ({ ...tpl, matchCount: new Set(usable.map(i => templateFitKey(tpl, i)).filter(Boolean)).size }))
        .filter(tpl => tpl.matchCount > 0)
        .sort((a, b) => b.matchCount - a.matchCount)
        .slice(0, MAX_IDEAS);
    },
    // Détail de l'idée vide-frigo actuellement ouverte dans la modale.
    openTemplate_() {
      if (!this.openTemplateId) return null;
      return FRIDGE_TEMPLATES.find(t => t.id === this.openTemplateId) || null;
    },
    // Articles du Frigo pertinents pour l'idée ouverte : ceux dont le TYPE est accepté par le
    // gabarit (v0.5.2, matrice validée). Ingrédient inconnu : repli sur le rayon ("suits").
    openTemplateMatchedItems() {
      if (!this.openTemplate_) return [];
      const tpl = this.openTemplate_;
      return this.fridgeGrouped
        .map(g => ({
          category: g.name,
          // les basiques (sel, huile, épices…) sont exclus de la sélection
          items: g.items.filter(i => !isBasicLine(i.name, i.unit) && templateFitKey(tpl, i))
        }))
        .filter(g => g.items.length);
    },

    // ------------------------------------------------ popularité & statistiques (v0.5.4)
    // Nombre de fois et dernière date, sur tout le journal (cartes, fiche, tris).
    recipeCookStats() { return statsByRef(this.cookedLog, "recipe"); },
    // Plats pas cuisinés depuis longtemps (v0.5.5) : ruban « À refaire ? » de l'onglet Recettes.
    forgottenSuggestions() {
      return forgottenRecipes(this.cookedLog, {
        exists: id => !!this.recipeById(id),
        exclude: this.weekSelections.map(s => s.recipeId)
      }).map(x => ({ ...x, recipe: this.recipeById(x.refId) }));
    },
    // ------------------------------------------------ saison et suggestions (v0.8)
    seasonByRecipe() {
      const month = new Date().getMonth();
      return Object.fromEntries(this.allRecipes.map(r => [r.id, seasonInfo(r, month)]));
    },
    seasonsByRecipe() {
      void this.customIngredients;
      return Object.fromEntries(this.allRecipes.map(r => [r.id, recipeSeasons(r)]));
    },
    seasonFilterOptions() { return SEASON_FILTERS; },
    activeSeasonFilter() { return SEASON_FILTERS.find(f => f.key === this.seasonFilter) || null; },
    seasonShares() {
      return Object.fromEntries(Object.entries(this.seasonByRecipe).map(([id, s]) => [id, s.share]));
    },
    rankedSuggestions() {
      // Une recette tout juste ajoutée depuis la liste reste à sa place tant qu'on ne demande pas
      // d'autres idées : la liste ne saute pas sous le doigt.
      const week = this.weekSelections
        .filter(s => !this.addedSuggestions.includes(s.recipeId))
        .map(s => ({ recipe: applySwaps(this.recipeById(s.recipeId), s.swaps), servings: s.servings }))
        .filter(s => s.recipe);
      return rankSuggestions({
        recipes: this.allRecipes,
        week,
        fridge: this.fridgeItemsList,
        favorites: this.favoriteRecipeIds,
        cookStats: this.recipeCookStats,
        hidden: this.hiddenSuggestions,
        proteinTags: PROTEIN_TAGS,
        originTags: ORIGIN_TAGS,
        seen: this.seenSuggestions
      });
    },
    weekSuggestions() {
      return fillSlots(this.pinnedSuggestions, this.rankedSuggestions)
        .map(s => ({ ...s, recipe: this.recipeById(s.id) }));
    },
    hiddenRecipes() {
      return this.hiddenSuggestions.map(id => this.recipeById(id)).filter(Boolean)
        .sort((a, b) => a.title.localeCompare(b.title, "fr"));
    },
    statsRange() {
      return periodRange(this.statsPeriod, new Date(), { start: this.statsCustomStart, end: this.statsCustomEnd });
    },
    statsLog() { return inRange(this.cookedLog, this.statsRange); },
    statsTotal() { return this.statsLog.length; },
    statsDistinctRecipes() { return distinctRecipes(this.statsLog); },
    // Classements sur la période ; recettes supprimées écartées (elles restent dans le total).
    statsRecipeRanking() {
      return ranking(this.statsLog, "recipe", id => !!this.recipeById(id))
        .map(x => ({ ...x, recipe: this.recipeById(x.refId) }));
    },
    statsIdeaRanking() {
      return ranking(this.statsLog, "idea", id => FRIDGE_TEMPLATES.some(t => t.id === id))
        .map(x => ({ ...x, tpl: FRIDGE_TEMPLATES.find(t => t.id === x.refId) }));
    },
    householdRecipeCount() { return householdRecipes(this.allRecipes).length; },
    statsProteinBreakdown() { return breakdown(this.statsLog, id => this.recipeById(id), PROTEIN_TAGS); },
    statsOriginBreakdown() { return breakdown(this.statsLog, id => this.recipeById(id), ORIGIN_TAGS); }
  },

  methods: {
    ...ideasMethods,
    // ---------------------------------------------------------------- utils
    recipeById(id) { return this.allRecipes.find(r => r.id === id); },
    recipeIndex(id) { return this.allRecipes.findIndex(r => r.id === id); },
    isSelected(id) { return this.weekSelections.some(s => s.recipeId === id); },
    formatQty,
    formatCookDate(iso) { return formatCookDate(iso); },
    // « Cuisinée 4× · dernière fois le 12/12 » ; texte court pour les cartes.
    cookSummary(id, short = false) {
      const s = this.recipeCookStats[id];
      if (!s) return short ? "" : "Jamais cuisinée";
      const date = formatCookDate(s.last);
      return short ? `🍳 ${s.count}× · ${date}` : `Cuisinée ${s.count}× · dernière fois le ${date}`;
    },
    barWidth(count, rows) {
      const max = Math.max(1, ...rows.map(r => r.count));
      return Math.max(4, Math.round((count / max) * 100)) + "%";
    },
    async refreshCookedLog() { this.cookedLog = await this.store.getCookedLog(); },
    // ------------------------------------------------ sauvegarde (v0.5.5)
    // Crée le fichier dans le navigateur et le propose au téléchargement (rien n'est envoyé).
    downloadFile(name, text, type) {
      const url = URL.createObjectURL(new Blob([text], { type }));
      const a = document.createElement("a");
      a.href = url; a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    // Relit les données depuis le stockage pour sauvegarder l'état le plus récent.
    async downloadBackup() {
      try {
        const s = this.store;
        const [customRecipes, recipeOverrides, favorites, weekSelections, weekIdeas, listOverrides,
          fridgeItems, quantityOverrides, customIngredients, cookedLog, householdSettings, hiddenSuggestions] = await Promise.all([
          s.getCustomRecipes(), s.getRecipeOverrides(), s.getFavorites(), s.getWeekSelections(), s.getWeekIdeas(),
          s.getOverrides(), s.getFridgeItems(), s.getQuantityOverrides(), s.getCustomIngredients(),
          s.getCookedLog(), s.getHouseholdSettings(), s.getHiddenSuggestions()
        ]);
        const now = new Date();
        const backup = buildBackup({
          data: { customRecipes, recipeOverrides, favorites, weekSelections, weekIdeas, listOverrides,
            fridgeItems, quantityOverrides, customIngredients, cookedLog, householdSettings, hiddenSuggestions },
          mode: this.storeMode, familyName: this.family?.name, now
        });
        this.downloadFile(backupFileName("json", now), JSON.stringify(backup, null, 2), "application/json");
        this.showToast("Sauvegarde téléchargée 💾");
      } catch (e) {
        console.info("Sauvegarde impossible", e);
        this.showToast("Sauvegarde impossible pour l'instant");
      }
    },
    // v0.6 : bibliothèque entière en .sql restaurable (copie telle que chargée, sans les surcouches).
    downloadLibrarySql() {
      if (!this.libraryRecipes.length) { this.showToast("Bibliothèque pas encore chargée"); return; }
      const now = new Date();
      this.downloadFile(backupFileName("sql", now), librarySqlBackup(this.libraryRecipes, now), "application/sql;charset=utf-8");
      this.showToast("Bibliothèque sauvegardée 📚");
    },
    downloadRecipesText() {
      const now = new Date();
      this.downloadFile(backupFileName("txt", now), recipesToText(householdRecipes(this.allRecipes), now), "text/plain;charset=utf-8");
      this.showToast("Recettes téléchargées 📄");
    },

    // ------------------------------------------------ réglages du foyer (v0.5.5)
    async refreshHouseholdSettings() { this.householdSettings = await this.store.getHouseholdSettings(); },
    // value : "" = « Selon la recette », sinon un nombre de 1 à 12.
    async setDefaultServings(value) {
      const previous = this.householdSettings;
      const defaultServings = cleanDefaultServings(value);
      this.householdSettings = { ...previous, defaultServings };
      try {
        this.householdSettings = await this.store.saveHouseholdSettings({ ...previous, defaultServings });
        this.showToast(defaultServings ? `Portions par défaut : ${defaultServings}` : "Portions selon la recette");
      } catch (e) {
        console.info("Réglage du foyer non enregistré", e);
        this.householdSettings = previous;
        this.showToast("Réglage indisponible pour l'instant");
      }
    },
    // Ajoute une cuisson au journal. Ne bloque jamais « Cuisiné » : renvoie false en cas d'échec.
    async recordCooked(kind, refId) {
      try {
        this.cookedLog = await this.store.addCookedEntry(kind, refId);
        return true;
      } catch (e) {
        console.info("Cuisson non comptée", e);
        return false;
      }
    },
    requestUncook(kind, refId, title) {
      const entry = latestEntry(this.cookedLog, kind, refId);
      if (!entry) return;
      this.pendingUncook = { kind, refId, entry, title };
    },
    cancelUncook() { this.pendingUncook = null; },
    // Retire seulement l'entrée du journal : ni le Frigo ni la semaine ne sont restaurés.
    async confirmUncook() {
      const p = this.pendingUncook;
      if (!p) return;
      this.pendingUncook = null;
      try {
        this.cookedLog = await this.store.removeCookedEntry(p.entry.id);
        this.showToast("Dernière cuisson retirée");
      } catch (e) { this.showToast(this.friendlyError(e)); }
    },
    setStatsPeriod(id) {
      this.statsPeriod = id;
      this.statsShowAllRecipes = false;
    },
    uniqueSourceTitles(sources) {
      const titles = [...new Set((sources || []).map(s => s.recipeTitle))];
      return titles.join(", ");
    },
    randomEmoji() { return EMOJI_CHOICES[Math.floor(Math.random() * EMOJI_CHOICES.length)]; },
    // Remonte les valeurs déjà sélectionnées en haut d'une liste d'options,
    // le reste gardant l'ordre alphabétique.
    sortSelectedFirst(options, selected) {
      const sel = new Set(selected);
      return [...options].sort((a, b) => {
        const aSel = sel.has(a) ? 0 : 1;
        const bSel = sel.has(b) ? 0 : 1;
        if (aSel !== bSel) return aSel - bSel;
        return a.localeCompare(b, "fr");
      });
    },
    setSeasonFilter(key) { this.seasonFilter = key; this.openDropdown = null; },
    toggleDropdown(name) { this.openDropdown = this.openDropdown === name ? null : name; },
    closeDropdown() { this.openDropdown = null; },
    // Toggle générique réutilisé par les 4 filtres (Protéine/Origine/Type de
    // repas/Tags) : re-cliquer sur une valeur déjà sélectionnée la retire.
    toggleFilterValue(listName, value) {
      const list = this[listName];
      const i = list.indexOf(value);
      if (i >= 0) list.splice(i, 1);
      else list.push(value);
    },
    removeActiveFilterChip(chip) {
      this.toggleFilterValue(chip.list, chip.value);
    },
    toggleMatchMode(modeKey) {
      this[modeKey] = this[modeKey] === "all" ? "any" : "all";
    },
    toggleFridgeOnly() { this.showFridgeOnly = !this.showFridgeOnly; },
    toggleVideFrigo() { this.videFrigoOpen = !this.videFrigoOpen; },
    toggleForgotten() { this.forgottenOpen = !this.forgottenOpen; },
    // « Il y a 45 jours · 3× »
    forgottenLabel(x) { return `Il y a ${x.days} jour${x.days > 1 ? "s" : ""} · ${x.count}×`; },
    setSortBy(val) {
      this.sortBy = val;
      this.rememberSorts();
      this.closeDropdown();
    },
    toggleSortDir() {
      this.sortDir = this.sortDir === "asc" ? "desc" : "asc";
      this.rememberSorts();
    },
    toggleCoursesSort() {
      this.coursesSortDir = this.coursesSortDir === "asc" ? "desc" : "asc";
      this.rememberSorts();
    },
    toggleFrigoSort() {
      this.frigoSortDir = this.frigoSortDir === "asc" ? "desc" : "asc";
      this.rememberSorts();
    },
    // Le choix de tri reste sur cet appareil (il n'est pas partagé par le foyer).
    rememberSorts() {
      saveSortPrefs({ recipes: { by: this.sortBy, dir: this.sortDir }, courses: this.coursesSortDir, frigo: this.frigoSortDir });
    },
    toggleFiltersOpen() { this.filtersOpen = !this.filtersOpen; },
    onPrepMinInput(e) {
      let v = Number(e.target.value);
      if (v > this.prepMaxMinutes) v = this.prepMaxMinutes;
      this.prepMinMinutes = v;
    },
    onPrepMaxInput(e) {
      let v = Number(e.target.value);
      if (v < this.prepMinMinutes) v = this.prepMinMinutes;
      this.prepMaxMinutes = v;
    },
    addIngredientFilter() {
      const v = canonicalName(this.ingredientInput);
      if (!v) return;
      if (!this.ingredientFilterList.includes(v)) this.ingredientFilterList.push(v);
      this.ingredientInput = "";
    },
    selectIngredientSuggestion(name) {
      const v = name.trim();
      if (!this.ingredientFilterList.includes(v)) this.ingredientFilterList.push(v);
      this.ingredientInput = "";
      this.ingredientInputFocused = false;
    },
    selectRecipeName(t) { this.recipeSearchQuery = t; this.recipeNameFocused = false; },
    onRecipeNameBlur() { setTimeout(() => { this.recipeNameFocused = false; }, 150); },
    onIngredientFocus() { this.ingredientInputFocused = true; },
    onIngredientBlur() { setTimeout(() => { this.ingredientInputFocused = false; }, 150); },
    removeIngredientFilter(i) { this.ingredientFilterList.splice(i, 1); },
    resetFilters() {
      this.showOnlyMine = false;
      this.showNeverCooked = false;
      this.showFridgeOnly = false;
      this.seasonFilter = null;
      this.recipeSearchQuery = "";
      this.selectedProteins = [];
      this.selectedOrigins = [];
      this.selectedMealTypes = [];
      this.selectedTags = [];
      this.proteinMatchMode = "any";
      this.originMatchMode = "any";
      this.mealTypeMatchMode = "any";
      this.tagsMatchMode = "any";
      this.prepMinMinutes = 0;
      this.prepMaxMinutes = PREP_SLIDER_MAX;
      this.ingredientFilterList = [];
      this.ingredientInput = "";
      this.ingredientMatchMode = "any";
      this.openDropdown = null;
    },
    // ---- rayons repliables (Courses et Frigo) ----
    rayonOpen(tab, name) {
      return isRayonOpen(this.foldedRayons[tab], name, tab === "courses" ? this.coursesQuery : this.fridgeQuery);
    },
    rayonsRepliesAvant(tab, groups, index) {
      const query = tab === "courses" ? this.coursesQuery : this.fridgeQuery;
      return foldedAbove(this.foldedRayons[tab], groups.map(g => g.name), index, query);
    },
    toggleRayon(tab, name, event) {
      const query = tab === "courses" ? this.coursesQuery : this.fridgeQuery;
      if (query.trim()) return; // pendant une recherche, les rayons restent ouverts
      const title = event.currentTarget;
      const repere = title.previousElementSibling; // place du titre dans la liste, même quand il est collé
      this.foldedRayons[tab] = toggleFolded(this.foldedRayons[tab], name);
      saveFoldPrefs(this.foldedRayons);
      // Touché alors qu'il était collé en haut : on revient à sa place, sinon le rayon reste hors de vue.
      this.$nextTick(() => {
        const ecart = repere.getBoundingClientRect().top - parseFloat(getComputedStyle(title).top);
        if (ecart < 0) window.scrollBy(0, ecart);
      });
    },
    // ---- édition de quantité (liste de courses ET restes, même mécanisme) ----
    openQtyEdit(item) {
      this.qtyEditItem = item;
      this.qtyEditInput = String(item.buyQty ?? ""); // total affiché (recettes + ajouts à la main)
    },
    cancelQtyEdit() {
      this.qtyEditItem = null;
      this.qtyEditInput = "";
    },
    async confirmQtyEdit() {
      const qty = Number(this.qtyEditInput);
      if (this.qtyEditInput === "" || !(qty >= 0)) { this.showToast("Indique une quantité valide"); return; }
      const item = this.qtyEditItem;
      if (item.manualIds.length && qty === item.buyQty) { this.cancelQtyEdit(); return; }
      try {
        const split = splitEditedTotal(qty, item.manualQty);
        await this.store.setQuantityOverride(item.derivedKey, split.derivedQty, item.unit);
        // La part ajoutée à la main ne change que si le nouveau total est plus petit qu'elle.
        if (split.manualQty < (item.manualQty || 0)) {
          await this.replaceManualRows(item.manualIds, split.manualQty > 0
            ? { name: item.name, qty: split.manualQty, unit: item.unit } : null);
        }
        this.cancelQtyEdit();
        this.showToast("Quantité mise à jour 👍");
      } catch (e) { this.showToast(this.friendlyError(e)); }
      await this.refreshShopping();
    },
    async clearQtyOverride() {
      if (!this.qtyEditItem) return;
      try {
        await this.store.deleteQuantityOverride(this.qtyEditItem.derivedKey);
        await this.refreshQuantityOverrides();
        this.cancelQtyEdit();
        this.showToast("Retour à la quantité calculée automatiquement");
      } catch (e) { this.showToast(this.friendlyError(e)); }
    },
    // ---- édition d'un article ajouté à la main ----
    openManualEdit(item) {
      this.manualEditItem = item;
      this.manualEditForm = { name: item.name, qty: item.buyQty ?? "", unit: item.unit || baseUnit(item.name) };
      this.editNameFocused = false;
    },
    cancelManualEdit() { this.manualEditItem = null; },
    async confirmManualEdit() {
      const parsed = parseOptionalQty(this.manualEditForm.qty);
      if (!parsed.ok) { this.showToast("Indique une quantité supérieure à 0, ou laisse vide"); return; }
      const item = this.manualEditItem;
      const checked = await this.checkEditForm(this.manualEditForm, item);
      if (!checked) return;
      try {
        await this.replaceManualRows(item.manualIds, { name: checked.name, qty: parsed.qty, unit: checked.unit });
        this.manualEditItem = null;
        this.showToast("Article mis à jour 👍");
      } catch (e) { this.showToast(this.friendlyError(e)); }
      await this.refreshShopping();
    },
    // ---- édition d'un article du Frigo (nom / unité / quantité) ----
    openFridgeEdit(item) {
      this.fridgeEditItem = item;
      this.fridgeEditForm = { name: item.name, qty: item.qty ?? "", unit: item.unit || baseUnit(item.name), frozen: !!item.frozen };
      this.editNameFocused = false;
    },
    cancelFridgeEdit() { this.fridgeEditItem = null; },
    async confirmFridgeEdit() {
      const qty = this.fridgeEditForm.qty === "" ? 0 : Number(this.fridgeEditForm.qty);
      if (!(qty >= 0)) { this.showToast("Indique une quantité valide"); return; }
      const item = this.fridgeEditItem;
      const checked = await this.checkEditForm(this.fridgeEditForm, item);
      if (!checked) return;
      try {
        const savedKey = normalizeKey(checked.name, checked.unit);
        const rawKeys = this.fridgeItems[item.key]?.rawKeys || [item.key];
        const target = rawKeys.includes(savedKey) ? savedKey : rawKeys[0];
        await this.store.updateFridgeItem(target, checked.name, checked.unit, qty, !!this.fridgeEditForm.frozen);
        for (const k of rawKeys) if (k !== target && k !== savedKey) await this.store.removeFridgeItem(k);
        // L'ancienne clé disparaît, ou le stock tombe à zéro : l'article redevient éligible aux courses.
        const newKey = stockKey(checked.name, checked.unit);
        if (newKey !== item.key) await this.store.removeRemovedOverride(item.key);
        await this.refreshFridge();
        if (!(this.fridgeItems[newKey]?.qty > 0)) await this.store.removeRemovedOverride(newKey);
        await this.refreshOverrides();
        this.fridgeEditItem = null;
        this.showToast("Article du Frigo mis à jour 👍");
      } catch (e) { this.showToast(this.friendlyError(e)); }
    },
    // ---- règles communes aux deux fenêtres ✏️ ----
    editUnits(form, item) {
      return item ? editUnitOptions(form.name, item.name, item.unit) : [];
    },
    // Pendant la frappe : si l'unité n'a plus de sens pour ce nom, on affiche l'unité de base.
    onEditNameInput(form, item) {
      const options = this.editUnits(form, item);
      if (!options.includes(form.unit)) form.unit = defaultUnitFor(form.name) || options[0];
    },
    pickEditName(form, item, name) {
      form.name = name;
      this.onEditNameInput(form, item);
      this.editNameFocused = false;
    },
    // Valide nom + unité via le référentiel. Renvoie { name, unit }, ou null (la fenêtre reste ouverte).
    async checkEditForm(form, item) {
      let name = form.name.trim();
      if (!name) { this.showToast("Le nom ne peut pas être vide"); return null; }
      // Nom inchangé et déjà connu : on n'y touche pas (sinon la clé changerait à notre insu).
      if (name !== item.name || isNewIngredient(name)) {
        name = await this.ensureKnownIngredient(name);
        if (!name) return null;
      }
      const options = editUnitOptions(name, item.name, item.unit);
      if (!options.includes(form.unit)) {
        form.name = name;
        form.unit = baseUnit(name);
        this.showToast(`Unité à confirmer pour ${name}, puis enregistre`);
        return null;
      }
      return { name, unit: form.unit };
    },
    // ---- ingrédient inconnu : classement obligatoire (rayon + 1 à 3 unités) ----
    askClassify(name, suggestions) {
      return new Promise(resolve => {
        this._classifyResolve = resolve;
        this.classifyModal = { name, rayon: "", units: [], suggestions: suggestions || [] };
      });
    },
    closeClassify(result) {
      const r = this._classifyResolve; this._classifyResolve = null; this.classifyModal = null;
      if (r) r(result);
    },
    cancelClassify() { this.closeClassify(null); },
    pickClassifySuggestion(n) { this.closeClassify(n); },
    toggleClassifyUnit(u) {
      const a = this.classifyModal.units, i = a.indexOf(u);
      if (i >= 0) a.splice(i, 1);
      else if (a.length < 3) a.push(u);
      else this.showToast("3 unités au maximum");
    },
    async confirmClassify() {
      const m = this.classifyModal;
      const name = m.name.trim();
      if (!name || !m.rayon || !m.units.length) return;
      try {
        const r = resolveIngredient(name);
        if (r.status === "exact" || r.status === "corrected") { this.closeClassify(r.ingredient); return; }
        await this.store.addCustomIngredient({ name, rayon: m.rayon, units: [...m.units] });
        await this.refreshCustomIngredients();
        this.closeClassify(name);
      } catch (e) { this.showToast(this.friendlyError(e)); }
    },
    // Renvoie le nom à utiliser (canonique si reconnu), ou null si l'utilisateur annule le classement.
    async ensureKnownIngredient(raw) {
      const t = (raw || "").trim();
      if (!t) return "";
      if (isKnownRecipeName(t)) return t; // ligne d'une recette d'origine, déjà rattachée au référentiel
      const r = resolveIngredient(t);
      if (r.status === "unknown" || r.status === "ambiguous") return this.askClassify(t, r.suggestions || []);
      return canonicalName(t);
    },
    // ---- gestion des ingrédients ajoutés (onglet Compte) ----
    async saveCustomIngredient(ci, patch) {
      const data = { name: ci.name, rayon: ci.rayon, units: ci.units, ...patch };
      if (!data.name.trim() || !data.units.length) return;
      try {
        await this.store.updateCustomIngredient(ci.id, data);
        await this.refreshCustomIngredients();
      } catch (e) { this.showToast(this.friendlyError(e)); await this.refreshCustomIngredients(); }
    },
    toggleCustomUnit(ci, u) {
      const a = [...ci.units], i = a.indexOf(u);
      if (i >= 0) { if (a.length === 1) return; a.splice(i, 1); }
      else if (a.length < 3) a.push(u);
      else { this.showToast("3 unités au maximum"); return; }
      this.saveCustomIngredient(ci, { units: a });
    },
    async deleteCustomIngredient(ci) {
      await this.store.removeCustomIngredient(ci.id);
      await this.refreshCustomIngredients();
    },
    // ---- autocomplétion unifiée (référentiel d'ingrédients) ----
    refSuggestions(text) {
      const q = (text || "").trim();
      return q ? suggestIngredients(q, 6) : [];
    },
    refUnits(name, current) { return unitOptionsFor(name, current || ""); },
    refIsNew(name) { return !!(name || "").trim() && isNewIngredient(name); },
    onFridgeNameInput() {
      const u = defaultUnitFor(this.newFridgeItemName);
      const opts = unitOptionsFor(this.newFridgeItemName);
      if (u) this.newFridgeItemUnit = u;
      else if (!opts.includes(this.newFridgeItemUnit)) this.newFridgeItemUnit = opts[0];
    },
    pickFridgeName(name) {
      this.newFridgeItemName = name;
      this.newFridgeItemUnit = defaultUnitFor(name) || unitOptionsFor(name)[0];
      this.fridgeNameFocused = false;
    },
    onExtraNameInput() {
      const opts = unitOptionsFor(this.extraName);
      const u = defaultUnitFor(this.extraName);
      if (u) this.extraUnit = u;
      else if (!opts.includes(this.extraUnit)) this.extraUnit = opts[0];
    },
    pickExtraName(name) {
      this.extraName = name;
      this.extraUnit = defaultUnitFor(name) || unitOptionsFor(name)[0];
      this.extraNameFocused = false;
    },
    onShoppingNameInput() {
      const opts = unitOptionsFor(this.newItemName);
      const u = defaultUnitFor(this.newItemName);
      if (u) this.newItemUnit = u;
      else if (!opts.includes(this.newItemUnit)) this.newItemUnit = opts[0];
    },
    pickShoppingName(name) {
      this.newItemName = name;
      this.newItemUnit = baseUnit(name);
      this.newItemFocused = false;
    },
    // ---- ajout manuel d'un article directement dans le Frigo ----
    async addFridgeItemManual() {
      if (!this.newFridgeItemName.trim()) return;
      const name = await this.ensureKnownIngredient(this.newFridgeItemName);
      if (!name) return;
      const choice = chooseUnit(name, this.newFridgeItemUnit);
      if (!choice.ok) {
        const refused = this.newFridgeItemUnit;
        this.newFridgeItemUnit = choice.unit;
        // Avec une quantité saisie, on ne change jamais l'unité en silence (500 g ≠ 500 pièces).
        if (this.newFridgeItemQty !== "") {
          this.newFridgeItemName = name;
          this.showToast(`« ${refused} » n'est pas une unité pour ${name} : vérifie, puis appuie sur +`);
          return;
        }
      }
      const qty = this.newFridgeItemQty === "" ? 0 : Number(this.newFridgeItemQty);
      if (!(qty >= 0)) { this.showToast("Indique une quantité valide"); return; }
      try {
        const unit = this.newFridgeItemUnit;
        const key = normalizeKey(name, unit);
        await this.store.addToFridge(key, name, unit, qty);
        await this.refreshFridge();
        this.newFridgeItemName = ""; this.newFridgeItemQty = ""; this.newFridgeItemUnit = "g";
        this.fridgeQuery = "";
        this.showToast(`${name} ajouté au Frigo 🧊`);
      } catch (e) { this.showToast(this.friendlyError(e)); }
    },
    showToast(msg) {
      this.toastMessage = msg;
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => { this.toastMessage = ""; }, 2400);
    },
    friendlyError(e) {
      const msg = (e && e.message) || "";
      if (msg.includes("already registered") || msg.includes("already exists")) return "Cet email est déjà utilisé.";
      if (msg.includes("Invalid login")) return "Email ou mot de passe incorrect.";
      if (msg.includes("Password should be")) return "Le mot de passe doit contenir au moins 6 caractères.";
      // Erreur non reconnue : on logge l'objet complet (Supabase y attache
      // souvent code / details / hint, bien plus précis que le message seul)
      // et on affiche ce qu'on a de plus utile à l'écran.
      console.error("Erreur complète :", e);
      let out = msg || "Une erreur est survenue.";
      if (e && e.code) out += ` [${e.code}]`;
      if (e && e.details) out += ` — détail : ${e.details}`;
      if (e && e.hint) out += ` — indice : ${e.hint}`;
      return out;
    },

    // ---------------------------------------------------------------- boot
    async refreshWeekSelections() {
      const raw = await this.store.getWeekSelections();
      // Correctif du 07/12/2026 : une recette inconnue de la bibliothèque en mémoire est seulement
      // masquée, jamais supprimée en base. La semaine est partagée par le foyer : une copie
      // périmée de la bibliothèque, sur un seul appareil, ne doit rien y effacer. Elle réapparaît
      // dès que la bibliothèque est rechargée (voir recheckLibrary).
      this.weekSelections = splitWeekSelections(raw, id => !!this.recipeById(id)).visible;
    },
    async refreshOverrides() { this.overrides = await this.store.getOverrides(); },
    async refreshCustomIngredients() {
      const list = await this.store.getCustomIngredients();
      registerCustomIngredients(list);
      this.customIngredients = list;
    },
    async refreshFridge() { this.fridgeRaw = await this.store.getFridgeItems(); },
    // v0.7 : les écritures portent sur les lignes d'origine d'un article affiché.
    async takeFromFridge(key, qty) {
      const entry = this.fridgeItems[key];
      if (!entry) return false;
      for (const op of subtractionPlan(entry, this.fridgeRaw, qty)) {
        if (op.remove) await this.store.removeFridgeItem(op.key);
        else await this.store.subtractFromFridge(op.key, op.qty);
      }
      return true;
    },
    async removeFromFridge(key) {
      for (const rawKey of this.fridgeItems[key]?.rawKeys || [key]) await this.store.removeFridgeItem(rawKey);
    },
    packText(pack) {
      const plural = pack.count > 1 ? "s" : "";
      return `${pack.count} ${pack.label}${plural} (${pack.count > 1 ? "de " : ""}${formatQty(pack.size, pack.unit)})`;
    },
    async refreshCustomRecipes() { this.customRecipes = await this.store.getCustomRecipes(); },
    // v0.6 : copie locale affichée tout de suite, puis vérification de la date en base ;
    // rechargement complet seulement si la bibliothèque a changé.
    async loadLibrary() {
      const storage = window.localStorage;
      const cached = readLibraryCache(storage);
      if (cached && !this.libraryRecipes.length) {
        this.libraryRecipes = cached.recipes;
        this.libraryStamp = cached.stamp;
      }
      const res = await refreshLibrary({
        cached,
        fetchStamp: () => this.store.getLibraryStamp(),
        fetchAll: () => this.store.getLibraryRecipes(),
      });
      this.libraryRecipes = res.recipes;
      this.libraryStamp = res.stamp;
      this.libraryStatus = res.status;
      this._libraryCheckedAt = Date.now();
      if (res.status === "fresh") writeLibraryCache(storage, res.stamp, res.recipes);
    },
    // Correctif du 07/12/2026 : la bibliothèque n'était lue qu'à l'ouverture. Un onglet resté
    // ouvert gardait donc une copie périmée. On compare la date en base au retour de l'onglet et
    // avant chaque mise à jour en temps réel ; au plus une vérification par minute. Renvoie true
    // si la bibliothèque a été rechargée.
    async recheckLibrary() {
      if (this.storeMode !== "supabase") return false;
      if (this._libraryChecking || !shouldRecheckLibrary(this._libraryCheckedAt, Date.now())) return false;
      this._libraryChecking = true;
      this._libraryCheckedAt = Date.now();
      try {
        const res = await recheckLibrary({
          current: { stamp: this.libraryStamp, recipes: this.libraryRecipes },
          fetchStamp: () => this.store.getLibraryStamp(),
          fetchAll: () => this.store.getLibraryRecipes(),
        });
        if (!res.changed) {
          if (res.status === "cache") this.libraryStatus = "cache"; // base de nouveau joignable, copie à jour
          return false;
        }
        this.libraryRecipes = res.recipes;
        this.libraryStamp = res.stamp;
        this.libraryStatus = "fresh";
        writeLibraryCache(window.localStorage, res.stamp, res.recipes);
        return true;
      } catch (e) {
        return false; // on garde la copie en mémoire, rien n'est supprimé
      } finally {
        this._libraryChecking = false;
      }
    },
    // ---------------------------------------------------------------- notifications (v0.9)
    async startPush() {
      if (this.storeMode !== "supabase") return;
      if (!this._notifier) {
        this._notifier = createNotifier({
          storage: localStorage,
          filter: names => stillInList(names, this.shoppingList),
          send: names => this.store.callNotify({ names }),
        });
      }
      try { await resyncPush(this.store); }
      catch (e) { console.info("Abonnement non réenregistré", e); }
      this.pushStatus = await pushState().catch(() => "unsupported");
      await this._notifier.flush(); // ajouts qui n'avaient pas pu partir
    },
    // Appelé après une action qui peut ajouter aux courses ; `before` = la liste d'avant.
    notifyAdded(before) {
      if (!this._notifier || this.familyMembers.length < 2) return;
      this._notifier.add(addedNames(before, this.shoppingList));
    },
    async activatePush() {
      this.pushBusy = true;
      try {
        if (await enablePush(this.store)) this.showToast("Notifications activées 🔔");
      } catch (e) {
        console.info("Activation impossible", e);
        this.showToast(this.isBrave
          ? "Brave bloque les notifications : voir la consigne sous le bouton"
          : "Impossible d'activer les notifications sur ce téléphone");
      }
      this.pushStatus = await pushState();
      this.pushBusy = false;
    },
    async deactivatePush() {
      this.pushBusy = true;
      try {
        await disablePush(this.store);
        this.showToast("Notifications désactivées sur ce téléphone");
      } catch (e) { this.showToast(this.friendlyError(e)); }
      this.pushStatus = await pushState();
      this.pushBusy = false;
    },
    async testPush() {
      this.pushBusy = true;
      try {
        const sub = await currentSubscription();
        const result = await this.store.callNotify({ test: true, endpoint: sub?.endpoint });
        this.showToast(result.sent ? "Essai envoyé 🔔" : "Essai non envoyé : désactive puis réactive les notifications");
      } catch (e) {
        const known = {
          cle_absente: "La clé d'envoi manque dans Supabase (VAPID_PRIVATE_KEY)",
          cle_incoherente: "La clé d'envoi dans Supabase ne correspond pas à la clé publique",
        };
        this.showToast(known[e.message] || "Essai non envoyé, réessaie dans un instant");
      }
      this.pushBusy = false;
    },
    // Toucher une notification ouvre l'onglet Courses, avec une liste à jour.
    listenNotificationClicks() {
      const params = new URLSearchParams(location.search);
      if (params.get("tab") === "courses") {
        this.activeTab = "courses";
        history.replaceState(null, "", location.pathname);
      }
      // Quitter l'app envoie tout de suite les ajouts en attente (même si ce navigateur ne reçoit rien).
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") this._notifier?.flush();
      });
      if (!pushSupported()) return;
      navigator.serviceWorker.addEventListener("message", async (event) => {
        if (event.data?.type !== "open-courses") return;
        this.activeTab = "courses";
        if (this.session) await this.refreshAll();
      });
      navigator.serviceWorker.startMessages();
    },

    async onTabVisible() {
      if (document.visibilityState !== "visible" || !this.booted) return;
      if (await this.recheckLibrary() && this.session) await this.refreshAll();
      // Une app restée ouverte plusieurs jours : des plats ont pu arriver à échéance.
      if (this.session || this.storeMode === "local") await this.runAutoCook();
    },
    async retryLibrary() {
      this.libraryStatus = "loading";
      await this.loadLibrary();
      if (this.libraryStatus === "unavailable") { this.showToast("Toujours pas de connexion"); return; }
      if (this.storeMode === "local" || this.session) {
        await this.refreshAll();
        await this.runAutoCook();
      }
    },
    async refreshRecipeOverrides() { this.recipeOverrides = await this.store.getRecipeOverrides(); },
    async refreshQuantityOverrides() { this.quantityOverrides = await this.store.getQuantityOverrides(); },
    async refreshFavorites() { this.favoriteRecipeIds = await this.store.getFavorites(); },
    async refreshFamilyMembers() { this.familyMembers = await this.store.getFamilyMembers(); },
    async refreshFamily() {
      this.family = await this.store.getFamily();
      if (this.family) await this.refreshFamilyMembers();
    },
    async refreshAll() {
      // On charge d'abord les recettes perso + surcouches, car la validation
      // des sélections de la semaine (refreshWeekSelections) a besoin de
      // connaître l'intégralité de allRecipes pour savoir quelles recettes
      // existent encore réellement.
      await Promise.all([this.refreshCustomRecipes(), this.refreshRecipeOverrides(), this.refreshCustomIngredients()]);
      await Promise.all([
        this.refreshWeekSelections(), this.refreshOverrides(),
        this.refreshFridge(), this.refreshQuantityOverrides(), this.refreshFavorites(),
        this.refreshWeekIdeas(), this.refreshCookedLog(), this.refreshHouseholdSettings(),
        this.refreshHiddenSuggestions()
      ]);
    },
    subscribeRealtime() {
      if (this._unsubscribe) this._unsubscribe();
      this._unsubscribe = this.store.subscribe(async () => {
        await this.recheckLibrary();
        this.refreshAll();
      });
    },

    // ---------------------------------------------------------------- auth
    async handleSignUp() {
      this.authError = ""; this.authLoading = true;
      try {
        this.profile = await this.store.signUp({ ...this.authForm });
        await this.postLogin();
      } catch (e) { this.authError = this.friendlyError(e); }
      this.authLoading = false;
    },
    async handleSignIn() {
      this.authError = ""; this.authLoading = true;
      try {
        this.profile = await this.store.signIn({ email: this.authForm.email, password: this.authForm.password });
        await this.postLogin();
      } catch (e) { this.authError = this.friendlyError(e); }
      this.authLoading = false;
    },
    async postLogin() {
      this.session = await this.store.getSession();
      this.setProfileForm();
      await this.refreshFamily();
      await this.refreshAll();
      this.subscribeRealtime();
      await this.runAutoCook();
      await this.startPush();
    },
    async handleSignOut() {
      // v0.9 : ce téléphone ne doit plus recevoir les notifications du compte qui le quitte.
      await this._notifier?.flush();
      this._notifier?.clear();
      await disablePush(this.store).catch(e => console.info("Désabonnement impossible", e));
      this.pushStatus = await pushState();
      if (this._unsubscribe) this._unsubscribe();
      await this.store.signOut();
      this.session = null; this.profile = null; this.family = null; this.familyMembers = [];
      this.weekSelections = []; this.overrides = { removed: [], manual: [] }; this.customRecipes = [];
      this.fridgeRaw = {};
      this.weekIdeas = [];
      this.cookedLog = [];
      this.householdSettings = { defaultServings: null };
      this.hiddenSuggestions = []; this.addedSuggestions = []; this.seenSuggestions = []; this.pinnedSuggestions = [];
      this.accountTab = "stats";
    },

    // ---------------------------------------------------------------- profile
    setProfileForm() {
      this.profileForm = {
        firstName: this.profile?.first_name || "",
        lastName: this.profile?.last_name || "",
        email: this.profile?.email || "",
        birthdate: this.profile?.birthdate || ""
      };
    },
    async saveProfileForm() {
      const payload = {
        id: this.profile?.id,
        first_name: this.profileForm.firstName,
        last_name: this.profileForm.lastName,
        email: this.profileForm.email,
        birthdate: this.profileForm.birthdate
      };
      this.profile = await this.store.saveProfile(payload);
      this.showToast("Profil enregistré ✨");
    },

    // ---------------------------------------------------------------- family
    async handleCreateFamily() {
      try {
        this.family = await this.store.createFamily(this.familyNameInput || "Notre famille");
        await this.refreshFamilyMembers();
        await this.refreshAll();
        this.subscribeRealtime();
        this.showToast("Famille créée 🎉");
      } catch (e) { this.familyError = this.friendlyError(e); }
    },
    async handleJoinFamily() {
      this.familyError = "";
      try {
        this.family = await this.store.joinFamily(this.joinCodeInput.trim().toUpperCase());
        await this.refreshFamilyMembers();
        await this.refreshAll();
        this.subscribeRealtime();
        this.joinCodeInput = "";
        this.showToast("Tu as rejoint la famille 🎉");
      } catch (e) {
        this.familyError = /Trop d/.test(e && e.message)
          ? "Trop d'essais, réessaie dans une heure."
          : "Code invalide, vérifie avec ta/ton partenaire.";
      }
    },
    copyInviteCode() {
      if (!this.family) return;
      navigator.clipboard?.writeText(this.family.invite_code);
      this.showToast("Code copié !");
    },

    // ---------------------------------------------------------------- recipes / week
    handleCardTap(id) {
      // Le tap ouvre toujours le popup en aperçu — la recette n'est ajoutée
      // à la semaine qu'après confirmation (bouton "Ajouter à ma semaine"),
      // ce qui laisse le temps de choisir le nombre de portions d'abord.
      this.openRecipe(id);
    },
    openRecipe(id) {
      if (!this.recipeById(id)) {
        this.showToast("Cette recette n'existe plus dans la bibliothèque.");
        return;
      }
      const existing = this.weekSelections.find(s => s.recipeId === id);
      this.modalServings = initialServings({ existing, recipe: this.recipeById(id), householdDefault: this.householdSettings.defaultServings });
      this.openRecipeId = id;
    },
    closeModal() { this.openRecipeId = null; this.swapForm = null; },
    async changeServings(delta) {
      const next = nextServings(this.modalServings, delta);
      if (next === this.modalServings) return;
      this.modalServings = next;
      const recipeId = this.openRecipeId;
      // Si la recette est déjà dans la semaine, on synchronise en direct ;
      // sinon on ajuste juste l'aperçu, la sélection se fera au clic sur
      // "Ajouter à ma semaine".
      if (this.isSelected(recipeId)) {
        try {
          const before = this.aggregatedIngredients;
          const listBefore = this.shoppingList;
          await this.store.upsertWeekSelection(recipeId, next);
          await this.refreshWeekSelections();
          if (delta > 0) {
            await this.resurfaceNeeds(before, this.recipeKeys(recipeId));
            this.notifyAdded(listBefore);
          }
        } catch (e) { this.showToast(this.friendlyError(e)); }
      }
    },
    async addToWeekFromModal() {
      try {
        const recipeId = this.openRecipeId;
        const servings = this.modalServings;
        const previous = this.weekSelections.find(s => s.recipeId === recipeId);
        const before = this.aggregatedIngredients;
        const listBefore = this.shoppingList;
        await this.store.upsertWeekSelection(recipeId, servings);
        await this.refreshWeekSelections();
        if (!previous || servings > previous.servings) await this.resurfaceNeeds(before, this.recipeKeys(recipeId));
        this.notifyAdded(listBefore);
        this.showToast("Ajoutée à ta semaine 👍");
      } catch (e) { this.showToast(this.friendlyError(e)); }
    },
    // ------------------------------------------------ remplacer un ingrédient, pour cette fois
    openSwap(line) {
      if (!this.openSelection) return;
      const original = this.openRecipe_.ingredients[line.i];
      const source = {
        label: original.label,
        unit: original.unit,
        qty: scaledQty(original, this.modalServings, this.openRecipe_.baseServings)
      };
      // Déjà remplacée : on repart du choix en cours, aux portions affichées.
      const current = line.swapped && !line.removed ? line : null;
      const d = swapDefaults(current || source, current ? current.label : "");
      this.swapForm = {
        recipeId: this.openRecipeId, i: line.i, from: original.label, source,
        name: current ? current.label : "", qty: d.qty, unit: d.unit, units: d.units,
        qtyTouched: !!current, swapped: line.swapped, removed: line.removed, focused: false
      };
    },
    cancelSwap() { this.swapForm = null; },
    onSwapNameInput() {
      const f = this.swapForm;
      const d = swapDefaults(f.source, f.name);
      f.units = d.units;
      if (!f.qtyTouched) { f.qty = d.qty; f.unit = d.unit; }
      else if (!d.units.includes(f.unit)) f.unit = d.unit;
    },
    pickSwapName(name) {
      this.swapForm.name = name;
      this.swapForm.qtyTouched = false;
      this.onSwapNameInput();
      this.swapForm.focused = false;
    },
    async confirmSwap() {
      const form = this.swapForm;
      if (!form) return;
      if (!form.name.trim()) { this.showToast("Choisis le remplaçant"); return; }
      const atTaste = form.unit === "au-gout";
      const parsed = parseOptionalQty(form.qty);
      if (!atTaste && (!parsed.ok || parsed.qty === null)) { this.showToast("Indique une quantité supérieure à 0"); return; }
      const name = await this.ensureKnownIngredient(form.name);
      if (!name || this.swapForm !== form) return;
      if (!atTaste) {
        const choice = chooseUnit(name, form.unit);
        if (!choice.ok) {
          this.showToast(`« ${form.unit} » n'est pas une unité pour ${name} : vérifie, puis valide`);
          form.name = name;
          form.units = unitOptionsFor(name);
          form.unit = choice.unit;
          return;
        }
      }
      await this.saveSwap(form, {
        i: form.i, from: form.from, name, unit: form.unit,
        qty: atTaste ? null : parsed.qty, servings: this.modalServings
      }, `${form.from} → ${name}`);
    },
    async removeSwapLine() {
      const form = this.swapForm;
      if (form) await this.saveSwap(form, { i: form.i, from: form.from, name: null }, `Sans ${form.from}`);
    },
    async restoreSwapLine() {
      const form = this.swapForm;
      if (form) await this.saveSwap(form, null, `${form.from} remis`);
    },
    // `swap` null : la ligne d'origine revient. La liste de courses suit.
    async saveSwap(form, swap, message) {
      await this.runOnce("swap:" + form.recipeId, async () => {
        const sel = this.weekSelections.find(s => s.recipeId === form.recipeId);
        if (!sel) { this.showToast("Cette recette n'est plus dans ta semaine"); this.swapForm = null; return; }
        try {
          const before = this.aggregatedIngredients;
          const listBefore = this.shoppingList;
          const swaps = swap ? setSwap(sel.swaps, swap) : clearSwap(sel.swaps, form.i, form.from);
          await this.store.setWeekSwaps(form.recipeId, swaps);
          await this.refreshWeekSelections();
          await this.resurfaceNeeds(before, this.recipeKeys(form.recipeId));
          this.notifyAdded(listBefore);
          this.swapForm = null;
          this.showToast(message);
        } catch (e) { this.showToast(this.friendlyError(e)); }
      });
    },
    swapSummary(sel) {
      const n = countSwaps(this.recipeById(sel.recipeId), sel.swaps);
      return n ? ` · ${n} ingrédient${n > 1 ? "s" : ""} changé${n > 1 ? "s" : ""}` : "";
    },

    // ------------------------------------------------ suggestions de la semaine (v0.8)
    nextSuggestions() {
      const shown = [...this.seenSuggestions, ...this.weekSuggestions.map(s => s.id)];
      // Plus rien de nouveau après cette page : on repart du début.
      const left = this.rankedSuggestions.length - this.weekSuggestions.length;
      this.seenSuggestions = left > 0 ? shown : [];
      this.addedSuggestions = [];
      this.pinnedSuggestions = [];
    },
    pinSuggestions() {
      this.pinnedSuggestions = this.weekSuggestions.map(s => s.id);
    },
    async addSuggestion(id) {
      const recipe = this.recipeById(id);
      if (!recipe || this.isSelected(id)) return;
      try {
        const servings = initialServings({ recipe, householdDefault: this.householdSettings.defaultServings });
        const before = this.aggregatedIngredients;
        const listBefore = this.shoppingList;
        this.pinSuggestions();
        this.addedSuggestions = [...this.addedSuggestions, id];
        await this.store.upsertWeekSelection(id, servings);
        await this.refreshWeekSelections();
        await this.resurfaceNeeds(before, this.recipeKeys(id));
        this.notifyAdded(listBefore);
        this.showToast("Ajoutée à ta semaine 👍");
      } catch (e) {
        this.addedSuggestions = this.addedSuggestions.filter(x => x !== id);
        this.showToast(this.friendlyError(e));
      }
    },
    async refreshHiddenSuggestions() { this.hiddenSuggestions = await this.store.getHiddenSuggestions(); },
    async hideSuggestion(id) {
      this.pinSuggestions();
      try {
        this.hiddenSuggestions = await this.store.hideSuggestion(id);
        this.showToast("Elle ne sera plus proposée (Mon compte pour annuler)");
      } catch (e) {
        console.info("Recette non écartée", e);
        this.showToast("Indisponible pour l'instant");
      }
    },
    async unhideSuggestion(id) {
      try {
        this.hiddenSuggestions = await this.store.unhideSuggestion(id);
        this.showToast("Elle pourra de nouveau être proposée");
      } catch (e) { this.showToast(this.friendlyError(e)); }
    },
    async removeFromWeek() {
      await this.store.removeWeekSelection(this.openRecipeId);
      await this.refreshWeekSelections();
      this.closeModal();
      this.showToast("Recette retirée de ta semaine");
    },
    async quickRemoveFromWeek(id) {
      await this.store.removeWeekSelection(id);
      await this.refreshWeekSelections();
    },
    isFavorite(id) { return this.favoriteRecipeIds.includes(id); },
    async toggleFavorite(id) {
      try {
        this.favoriteRecipeIds = await this.store.toggleFavorite(id);
      } catch (e) { this.showToast(this.friendlyError(e)); }
    },
    async deleteOpenCustomRecipe() {
      if (!this.openRecipe_ || !this.openRecipe_.isCustom) return;
      await this.store.deleteCustomRecipe(this.openRecipeId);
      await this.store.removeWeekSelection(this.openRecipeId);
      await this.refreshCustomRecipes();
      await this.refreshWeekSelections();
      this.closeModal();
      this.showToast("Recette supprimée");
    },

    // ---------------------------------------------------------------- shopping list
    // Une ligne affichée peut regrouper plusieurs ajouts à la main : on les remplace par un seul
    // (`data`), ou on les supprime tous (`data` null). On écrit avant de supprimer.
    async replaceManualRows(ids, data) {
      const [first, ...rest] = ids;
      if (data) await this.store.updateManualItem(first, data);
      for (const id of data ? rest : ids) await this.store.removeManualItem(id);
    },
    async refreshShopping() {
      await this.refreshOverrides();
      await this.refreshQuantityOverrides();
    },
    // Empêche un double appui d'exécuter deux fois la même action (quantités doublées).
    async runOnce(lockKey, action) {
      this._locks = this._locks || new Set();
      if (this._locks.has(lockKey)) return;
      this._locks.add(lockKey);
      try { await action(); }
      finally { this._locks.delete(lockKey); }
    },
    // Recette ajoutée ou portions augmentées : ce que le stock ne couvre pas réapparaît dans la
    // liste, même après un achat ou un ✕. `before` : les besoins agrégés d'avant le changement.
    async resurfaceNeeds(before, keys) {
      const { unhide, resetQty } = needsToResurface(before, this.aggregatedIngredients, keys, this.fridgeItems);
      for (const key of unhide) {
        if (this.overrides.removed.includes(key)) await this.store.removeRemovedOverride(key);
      }
      for (const key of resetQty) {
        if (this.quantityOverrides[key]) await this.store.deleteQuantityOverride(key);
      }
      await this.refreshShopping();
    },
    recipeKeys(recipeId) {
      const sel = this.weekSelections.find(s => s.recipeId === recipeId);
      const recipe = applySwaps(this.recipeById(recipeId), sel?.swaps);
      return (recipe?.ingredients || []).map(i => stockKey(i.name, i.unit));
    },
    // ↩ : l'article quitte le Frigo et repart dans la liste de courses avec sa quantité.
    // On l'ajoute d'abord aux courses : en cas d'échec, il reste au Frigo.
    async returnToShoppingList(item) {
      await this.runOnce("fridge:" + item.key, async () => {
        const name = await this.ensureKnownIngredient(item.name);
        if (!name) return;
        const current = this.fridgeItems[item.key];
        if (!current) return;
        const entry = returnEntry(current, name, "manual-" + uid());
        const listBefore = this.shoppingList;
        try {
          await this.store.addManualItem(entry);
          try {
            await this.removeFromFridge(item.key);
          } catch (e) {
            await this.store.removeManualItem(entry.id).catch(() => {});
            throw e;
          }
          await this.store.removeRemovedOverride(item.key);
          await this.refreshFridge();
          await this.refreshShopping();
          // Une quantité fixée à la main sur la ligne rejointe est périmée : on recalcule.
          const line = this.shoppingList.find(l => l.manualIds.includes(entry.id));
          if (line && line.derivedKey && this.quantityOverrides[line.derivedKey]) {
            await this.store.deleteQuantityOverride(line.derivedKey);
          }
          this.showToast(`${name} → liste de courses 🛒`);
        } catch (e) { this.showToast(this.friendlyError(e)); }
        await this.refreshFridge();
        await this.refreshShopping();
        this.notifyAdded(listBefore);
      });
    },
    lineQtyText(line) {
      if (line.pack) return this.packText(line.pack);
      return !line.isAuGout && line.buyQty ? formatQty(line.buyQty, line.unit) : "à préciser";
    },
    // 🛒 : l'article reste au Frigo et s'ajoute à la liste de courses.
    async openRebuy(item) {
      await this.runOnce("rebuy:" + item.key, async () => {
        const name = await this.ensureKnownIngredient(item.name);
        if (!name) return;
        const d = rebuyDefaults(item, name);
        const pack = d.packLabel ? this.packText({ count: 1, label: d.packLabel, size: d.qty, unit: d.unit }) : "";
        this.rebuy = { key: item.key, name, qty: d.qty, unit: d.unit, pack, units: editUnitOptions(name, name, d.unit) };
      });
    },
    cancelRebuy() { this.rebuy = null; },
    async confirmRebuy() {
      const form = this.rebuy;
      if (!form) return;
      const parsed = parseOptionalQty(form.qty);
      if (!parsed.ok) { this.showToast("Indique une quantité supérieure à 0, ou laisse vide"); return; }
      await this.runOnce("rebuy:" + form.key, async () => {
        try {
          const listBefore = this.shoppingList;
          await this.store.addManualItem({ id: "manual-" + uid(), name: form.name, qty: parsed.qty, unit: form.unit });
          await this.refreshOverrides();
          this.notifyAdded(listBefore);
          this.rebuy = null;
          this.showToast(`${form.name} → liste de courses 🛒`);
        } catch (e) { this.showToast(this.friendlyError(e)); }
      });
    },
    // Cocher un article pendant les courses : il quitte la liste et rejoint
    // le Frigo avec la quantité réellement achetée (buyQty), pas le besoin
    // théorique. Cumulatif : s'il y en avait déjà, ça s'additionne.
    // L'article disparaît de la liste de façon garantie, même s'il avait une
    // quantité modifiée à la main (l'override est alors effacé).
    async moveToFridge(item) {
      await this.runOnce("line:" + item.key, async () => {
        // Ligne purement manuelle : le nom passe par le référentiel (les anciennes lignes peuvent
        // être inconnues), et la clé du Frigo est nom|unité, comme pour les recettes.
        let validName = item.name;
        if (item.isManual) {
          validName = await this.ensureKnownIngredient(item.name);
          if (!validName) return;
        }
        try {
          const bought = resolvePurchase(item, validName);
          await this.store.addToFridge(bought.key, bought.name, bought.unit, bought.qty);
          for (const id of item.manualIds) await this.store.removeManualItem(id);
          if (item.derivedKey) {
            if (item.isOverridden) await this.store.deleteQuantityOverride(item.derivedKey);
            await this.store.addRemovedOverride(item.derivedKey);
          }
          this.showToast(`${bought.name} ajouté au Frigo 🧊`);
        } catch (e) { this.showToast(this.friendlyError(e)); }
        await this.refreshFridge();
        await this.refreshShopping();
      });
    },
    // Si l'article était masqué de la liste de courses suite à un achat
    // précédent, on décolle cette étiquette : le stock repart à zéro, donc
    // il redevient éligible si une recette en a besoin.
    async removeFridgeItemAction(key) {
      try {
        await this.removeFromFridge(key);
        await this.store.removeRemovedOverride(key);
        await this.refreshFridge();
        await this.refreshOverrides();
      } catch (e) { this.showToast(this.friendlyError(e)); }
    },
    // "Cuisinée" depuis Ma semaine : déduit du Frigo les ingrédients de la
    // recette (hors indispensables/staples), à l'échelle des portions
    // choisies, puis retire la recette de la semaine. Tout ingrédient dont
    // le stock retombe à zéro redevient éligible à la liste de courses.
    async markRecipeCooked(id) {
      const sel = this.weekSelections.find(s => s.recipeId === id);
      const recipe = applySwaps(this.recipeById(id), sel?.swaps);
      if (!recipe || !sel) return;
      try {
        const used = recipeUsage(recipe, sel.servings);
        const touchedKeys = [...used.keys()];
        for (const [key, qty] of used) await this.takeFromFridge(key, qty);
        await this.refreshFridge();
        for (const key of touchedKeys) {
          if (!this.fridgeItems[key]) await this.store.removeRemovedOverride(key);
        }
        await this.refreshOverrides();
        await this.store.removeWeekSelection(id);
        await this.refreshWeekSelections();
        const counted = await this.recordCooked("recipe", recipe.id);
        this.showToast(counted ? `${recipe.title} cuisinée 🍳` : `${recipe.title} cuisinée 🍳 (non comptée dans les statistiques)`);
      } catch (e) { this.showToast(this.friendlyError(e)); }
    },
    // ------------------------------------------------ v0.10 : « Cuisiné ? » après 7 jours
    autoCookLabel(addedAt) {
      const left = daysBeforeAutoCook(addedAt);
      if (left === 1) return "déduit tout seul demain";
      return left === 2 ? "déduit tout seul dans 2 jours" : "";
    },
    // À l'ouverture de l'app et au retour sur l'onglet.
    async runAutoCook() {
      await this.runOnce("auto-cook", async () => {
        const before = autoCookCutoff();
        const dueRecipes = this.weekSelections.filter(s => isDue(s.addedAt));
        const dueIdeas = this.weekIdeas.filter(i => isDue(i.addedAt));
        if (!dueRecipes.length && !dueIdeas.length) return;
        let done = 0;
        try {
          for (const s of dueRecipes) {
            const sel = await this.store.claimWeekSelection(s.recipeId, before);
            if (!sel) continue;
            await this.deductAutomatically("recipe", sel.recipeId,
              () => recipeUsage(applySwaps(this.recipeById(sel.recipeId), sel.swaps), sel.servings),
              { selection: sel }, () => this.store.restoreWeekSelection(sel));
            done++;
          }
          for (const i of dueIdeas) {
            const idea = await this.store.claimWeekIdea(i.id, before);
            if (!idea) continue;
            await this.deductAutomatically("idea", idea.templateId, () => ideaUsage(idea.items),
              { idea }, () => this.store.addWeekIdea(idea.templateId, idea.items));
            done++;
          }
        } catch (e) { console.info("Déduction automatique interrompue", e); }
        await this.refreshAfterAutoCook();
        if (done) this.showToast(done > 1 ? `${done} plats déduits : réponds dans Ma semaine` : "1 plat déduit : réponds dans Ma semaine");
      });
    },
    // On note d'abord de quoi annuler, puis on retire du Frigo. Si la note échoue, le plat revient.
    async deductAutomatically(kind, refId, makeUsage, origin, putBack) {
      let plan, gone;
      try {
        await this.refreshFridge();
        await this.refreshOverrides();
        const usage = makeUsage();
        plan = deductionPlan(usage, this.fridgeItems, this.fridgeRaw);
        gone = [...usage.keys()].filter(key => {
          const entry = this.fridgeItems[key];
          return !entry || entry.rawKeys.every(k => plan.some(p => p.key === k && p.remove));
        });
        const unhidden = gone.filter(key => this.overrides.removed.includes(key));
        await this.store.addCookedEntry(kind, refId, { ...origin, fridge: plan, unhidden });
      } catch (e) {
        await putBack();
        throw e;
      }
      for (const p of plan) {
        if (p.remove) await this.store.removeFridgeItem(p.key);
        else await this.store.subtractFromFridge(p.key, p.qty);
      }
      for (const key of gone) await this.store.removeRemovedOverride(key);
    },
    async refreshAfterAutoCook() {
      await Promise.all([this.refreshWeekSelections(), this.refreshWeekIdeas(), this.refreshFridge(),
        this.refreshOverrides(), this.refreshCookedLog()]);
    },
    // « Oui » : on garde la déduction, il n'y a plus rien à annuler.
    async confirmAutoCooked(id) {
      try { this.cookedLog = await this.store.confirmAutoCooked(id); }
      catch (e) { this.showToast(this.friendlyError(e)); }
    },
    // « Non » : le Frigo et la semaine reviennent comme avant, avec un compteur neuf.
    async rejectAutoCooked(id) {
      await this.runOnce("auto:" + id, async () => {
        try {
          const entry = await this.store.takeAutoCooked(id);
          if (entry) {
            const { selection, idea, fridge, unhidden } = entry.autoUndo;
            for (const row of fridge || []) await this.store.restoreFridge(row);
            for (const key of unhidden || []) await this.store.addRemovedOverride(key);
            if (selection) await this.store.restoreWeekSelection({ ...selection, addedAt: new Date().toISOString() });
            if (idea) await this.store.addWeekIdea(idea.templateId, idea.items);
            this.showToast("Remis dans ta semaine");
          }
        } catch (e) { this.showToast(this.friendlyError(e)); }
        await this.refreshAfterAutoCook();
      });
    },

    // ------------------------------------------------ v0.10 : « Toujours là ? », « Congelé »
    freshnessOf(item) { return freshness(item); },
    showBenefits() { this.$refs.benefits?.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
    async setFridgeState(key, state) {
      await this.runOnce("state:" + key, async () => {
        try {
          for (const raw of this.fridgeItems[key]?.rawKeys || []) await this.store.setFridgeState(raw, state);
        } catch (e) { this.showToast(this.friendlyError(e)); }
        await this.refreshFridge();
      });
    },
    async confirmStillThere(key) { await this.setFridgeState(key, { seenAt: new Date().toISOString() }); },
    async markFrozen(key) { await this.setFridgeState(key, { seenAt: new Date().toISOString(), frozen: true }); },
    // « Non » : il quitte le Frigo et revient dans la liste.
    async markGone(key) {
      const listBefore = this.shoppingList;
      await this.removeFridgeItemAction(key);
      this.notifyAdded(listBefore);
    },
    openCheckEdit(key) { if (this.fridgeItems[key]) this.openFridgeEdit(this.fridgeItems[key]); },

    // ✕ retire toute la ligne (besoin des recettes et ajouts à la main), après confirmation.
    requestRemove(item) { this.pendingRemoveItem = item; },
    async confirmRemove() {
      const item = this.pendingRemoveItem;
      if (!item) return;
      this.pendingRemoveItem = null;
      try {
        if (item.derivedKey) {
          await this.store.addRemovedOverride(item.derivedKey);
          if (item.isOverridden) await this.store.deleteQuantityOverride(item.derivedKey);
        }
        await this.replaceManualRows(item.manualIds, null);
        this.showToast("Ingrédient retiré de la liste");
      } catch (e) { this.showToast(this.friendlyError(e)); }
      await this.refreshShopping();
    },
    cancelRemove() { this.pendingRemoveItem = null; },
    async addManualItem() {
      if (!this.newItemName.trim()) return;
      const parsed = parseOptionalQty(this.newItemQty);
      if (!parsed.ok) { this.showToast("Indique une quantité supérieure à 0, ou laisse vide"); return; }
      const name = await this.ensureKnownIngredient(this.newItemName);
      if (!name) return;
      const choice = chooseUnit(name, this.newItemUnit);
      if (!choice.ok) {
        const refused = this.newItemUnit;
        this.newItemUnit = choice.unit;
        if (parsed.qty !== null) {
          this.newItemName = name;
          this.showToast(`« ${refused} » n'est pas une unité pour ${name} : vérifie, puis appuie sur +`);
          return;
        }
      }
      try {
        const item = { id: "manual-" + uid(), name, qty: parsed.qty, unit: choice.unit };
        const listBefore = this.shoppingList;
        await this.store.addManualItem(item);
        await this.refreshOverrides();
        this.notifyAdded(listBefore);
        this.newItemName = ""; this.newItemQty = ""; this.newItemUnit = "pièce";
        this.coursesQuery = ""; // sinon l'article ajouté peut rester masqué
      } catch (e) { this.showToast(this.friendlyError(e)); }
    },
    async shareShoppingList() {
      if (!this.shoppingListGrouped.length) { this.showToast("Ta liste de courses est vide"); return; }
      const lines = ["🛒 Liste de courses", ""];
      for (const group of this.shoppingListGrouped) {
        lines.push(group.name.toUpperCase());
        for (const item of group.items) {
          const qtyText = item.pack ? this.packText(item.pack) + " "
            : (!item.isAuGout && item.buyQty !== null) ? this.formatQty(item.buyQty, item.unit) + " " : "";
          lines.push(`- ${qtyText}${item.name}`);
        }
        lines.push("");
      }
      const text = lines.join("\n").trim();
      if (navigator.share) {
        try { await navigator.share({ title: "Liste de courses", text }); }
        catch (e) { /* l'utilisateur a annulé le partage, rien à faire */ }
      } else if (navigator.clipboard) {
        try {
          await navigator.clipboard.writeText(text);
          this.showToast("Liste copiée dans le presse-papier 📋");
        } catch (e) { this.showToast("Impossible de copier la liste."); }
      } else {
        this.showToast("Le partage n'est pas supporté sur ce navigateur.");
      }
    },

    // ---------------------------------------------------------------- add / import / edit recipe
    openAddRecipe() {
      this.resetRecipeForm();
      this.recipeFormMode = "choice";
      this.recipeFormModalOpen = true;
    },
    openEditRecipe(id) {
      const r = this.recipeById(id);
      if (!r) return;
      this.recipeForm = {
        title: r.title, subtitle: r.subtitle || "", baseServings: r.baseServings,
        prepMinutes: r.prepMinutes, difficulty: r.difficulty || "Facile", kcal: r.kcal,
        tags: [...(r.tags || [])], emoji: r.emoji, sourceUrl: r.sourceUrl || r.url || null,
        // la fiche s'édite avec son texte d'origine
        ingredients: r.ingredients.map(({ label, ...i }) => ({ ...i, name: label || i.name })),
        steps: [...r.steps]
      };
      this.editingRecipeId = id;
      this.recipeFormMode = "manual";
      this.recipeFormModalOpen = true;
      this.closeModal();
    },
    closeRecipeFormModal() { this.recipeFormModalOpen = false; this.editingRecipeId = null; },
    handleFormBack() {
      if (this.editingRecipeId) this.closeRecipeFormModal();
      else this.recipeFormMode = "choice";
    },
    resetRecipeForm() {
      this.importUrl = "";
      this.importError = "";
      this.editingRecipeId = null;
      this.activeIngredientRowIndex = null;
      this.recipeTagInput = "";
      this.recipeTagInputFocused = false;
      this.recipeForm = {
        title: "", subtitle: "", baseServings: BASE_MIN, prepMinutes: 30,
        difficulty: "Facile", kcal: null, tags: [], emoji: this.randomEmoji(),
        sourceUrl: null,
        ingredients: [this.blankIngredient()],
        steps: [""]
      };
    },
    blankIngredient() { return { name: "", qty: null, unit: "g", staple: false }; },
    addIngredientRow() { this.recipeForm.ingredients.push(this.blankIngredient()); },
    removeIngredientRow(i) { this.recipeForm.ingredients.splice(i, 1); },
    addStepRow() { this.recipeForm.steps.push(""); },
    removeStepRow(i) { this.recipeForm.steps.splice(i, 1); },
    pickEmoji(e) { this.recipeForm.emoji = e; },
    ingredientRowSuggestions(text) {
      const q = (text || "").trim().toLowerCase();
      if (!q) return [];
      return suggestIngredients(q, 6);
    },
    selectIngredientRowSuggestion(i, name) {
      this.recipeForm.ingredients[i].name = name;
      // Unité limitée à celles du référentiel, la première est pré-remplie.
      this.recipeForm.ingredients[i].unit = defaultUnitFor(name) || this.recipeForm.ingredients[i].unit;
      this.activeIngredientRowIndex = null;
    },
    onIngredientRowFocus(i) { this.activeIngredientRowIndex = i; },
    onIngredientRowBlur(i) {
      // Corrige la faute de frappe au départ du champ (carote -> Carotte) et cale l'unité si besoin.
      const row = this.recipeForm && this.recipeForm.ingredients[i];
      if (row && row.name.trim()) {
        const c = canonicalName(row.name);
        if (c !== row.name.trim()) row.name = c;
        const opts = unitOptionsFor(row.name);
        if (!opts.includes(row.unit) && row.unit !== "au-gout") row.unit = defaultUnitFor(row.name) || row.unit;
      }
      setTimeout(() => { this.activeIngredientRowIndex = null; }, 150);
    },
    addRecipeFormTag() {
      const v = this.recipeTagInput.trim();
      if (!v) return;
      if (!this.recipeForm.tags.includes(v)) this.recipeForm.tags.push(v);
      this.recipeTagInput = "";
    },
    selectRecipeFormTagSuggestion(tag) {
      if (!this.recipeForm.tags.includes(tag)) this.recipeForm.tags.push(tag);
      this.recipeTagInput = "";
      this.recipeTagInputFocused = false;
    },
    removeRecipeFormTag(i) { this.recipeForm.tags.splice(i, 1); },
    onRecipeTagFocus() { this.recipeTagInputFocused = true; },
    onRecipeTagBlur() { setTimeout(() => { this.recipeTagInputFocused = false; }, 150); },

    async handleImportRecipe() {
      if (!this.importUrl.trim()) return;
      this.importError = ""; this.importLoading = true;
      try {
        const parsed = await this.store.importRecipeFromUrl(this.importUrl.trim());
        // une recette importée pour 2 ou 12 arrive déjà ramenée entre 4 et 8
        const scaled = harmonizeServings({ baseServings: parsed.baseServings, ingredients: parsed.ingredients || [] });
        this.recipeForm = {
          title: parsed.title || "",
          subtitle: parsed.subtitle || "",
          baseServings: scaled.baseServings,
          prepMinutes: parsed.prepMinutes || 30,
          difficulty: "Facile",
          kcal: parsed.kcal || null,
          tags: (parsed.tags && parsed.tags.length) ? parsed.tags : ["Importée"],
          emoji: this.randomEmoji(),
          sourceUrl: this.importUrl.trim(),
          ingredients: scaled.ingredients.length ? scaled.ingredients : [this.blankIngredient()],
          steps: (parsed.steps && parsed.steps.length) ? parsed.steps : [""]
        };
        this.recipeFormMode = "manual";
        this.showToast("Recette importée — vérifie et complète si besoin 👀");
      } catch (e) {
        this.importError = this.friendlyError(e);
      }
      this.importLoading = false;
    },

    async saveRecipeForm() {
      if (!this.recipeForm.title.trim()) { this.showToast("Ajoute au moins un titre"); return; }
      const base = Number(this.recipeForm.baseServings);
      if (!Number.isInteger(base) || base < BASE_MIN || base > BASE_MAX) {
        this.showToast(`Les portions de base vont de ${BASE_MIN} à ${BASE_MAX} : ajuste aussi les quantités`);
        return;
      }
      const cleanIngredients = this.recipeForm.ingredients
        .filter(i => i.name && i.name.trim())
        .map(i => ({ name: i.name.trim(), qty: i.qty === "" ? null : Number(i.qty) || null, unit: i.unit || "pièce", staple: !!i.staple }));
      const cleanSteps = this.recipeForm.steps.map(s => s.trim()).filter(Boolean);
      if (cleanIngredients.length === 0) { this.showToast("Ajoute au moins un ingrédient"); return; }
      // Chaque ingrédient inconnu doit être classé avant l'enregistrement.
      for (const ing of cleanIngredients) {
        const n = await this.ensureKnownIngredient(ing.name);
        if (!n) { this.showToast("Enregistrement annulé : classe l'ingrédient « " + ing.name + " »"); return; }
        ing.name = n;
      }
      const payload = {
        title: this.recipeForm.title.trim(),
        subtitle: this.recipeForm.subtitle.trim(),
        baseServings: base,
        prepMinutes: Number(this.recipeForm.prepMinutes) || null,
        difficulty: this.recipeForm.difficulty,
        kcal: this.recipeForm.kcal ? Number(this.recipeForm.kcal) : null,
        tags: this.recipeForm.tags,
        emoji: this.recipeForm.emoji,
        sourceUrl: this.recipeForm.sourceUrl,
        ingredients: cleanIngredients,
        steps: cleanSteps
      };
      try {
        if (this.editingRecipeId) {
          const isCustom = this.customRecipes.some(r => r.id === this.editingRecipeId);
          if (isCustom) {
            await this.store.updateCustomRecipe(this.editingRecipeId, payload);
            await this.refreshCustomRecipes();
          } else if (this.storeMode === "supabase") {
            // v0.6 : modification directe de la bibliothèque (tout le foyer). Si la recette avait
            // une ancienne surcouche, le formulaire la contenait : elle est fusionnée puis retirée.
            const { recipe, stamp } = await this.store.updateLibraryRecipe(this.editingRecipeId, payload);
            this.libraryRecipes = replaceLibraryRecipe(this.libraryRecipes, recipe);
            this.libraryStamp = stamp;
            writeLibraryCache(window.localStorage, stamp, this.libraryRecipes);
            if (this.recipeOverrides[this.editingRecipeId]) {
              try { await this.store.deleteRecipeOverride(this.editingRecipeId); } catch (e) { /* la surcouche reste affichée */ }
              await this.refreshRecipeOverrides();
            }
          } else {
            await this.store.saveRecipeOverride(this.editingRecipeId, payload);
            await this.refreshRecipeOverrides();
          }
          this.showToast("Recette mise à jour ✨");
        } else {
          payload.id = "custom-" + uid();
          await this.store.addCustomRecipe(payload);
          await this.refreshCustomRecipes();
          this.showToast("Recette ajoutée à ta bibliothèque 🎉");
        }
        this.recipeFormModalOpen = false;
        this.editingRecipeId = null;
      } catch (e) { this.showToast(this.friendlyError(e)); }
    },
    async resetRecipeOverride() {
      if (!this.editingRecipeId) return;
      await this.store.deleteRecipeOverride(this.editingRecipeId);
      await this.refreshRecipeOverrides();
      this.recipeFormModalOpen = false;
      this.editingRecipeId = null;
      this.showToast("Recette réinitialisée à sa version d'origine");
    }
  },

  async mounted() {
    this.store = createStore();
    const info = await this.store.init();
    this.storeMode = info.mode;
    await this.loadLibrary();

    if (this.storeMode === "local") {
      this.profile = await this.store.getProfile();
      this.setProfileForm();
      await this.refreshAll();
      await this.runAutoCook();
    } else {
      this.session = await this.store.getSession();
      if (this.session) {
        this.profile = await this.store.getProfile();
        this.setProfileForm();
        await this.refreshFamily();
        await this.refreshAll();
        this.subscribeRealtime();
        await this.runAutoCook();
      }
    }
    this.booted = true;
    document.addEventListener("visibilitychange", () => { this.onTabVisible(); });
    this.listenNotificationClicks();
    if (this.session) await this.startPush();
  }
});

app.mount("#app");
