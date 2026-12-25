/**
 * Couche de persistance. Deux implémentations derrière la même interface :
 *  - LocalStore   : localStorage, un seul appareil, aucun compte requis.
 *  - SupaStore    : Supabase (auth + Postgres + Realtime), compte + famille
 *                    partagée entre plusieurs téléphones.
 *
 * app.js n'appelle jamais localStorage ou supabase-js directement : il passe
 * toujours par `Store.xxx()`, ce qui permet de basculer entre les deux modes
 * sans toucher au reste du code.
 */

import {
  DISCRETE_UNITS,
  normalizeKey,
  scaledQty,
  roundForBuying,
  isStapleIngredient,
  categorizeIngredient,
  uid,
} from './utils.js';
import { mapLibraryRow } from './library-logic.js';

const LS_KEYS = {
  profile: "repas_local_profile",
  weekSelections: "repas_local_week",
  overrides: "repas_local_overrides",
  fridge: "repas_local_fridge",
  customRecipes: "repas_local_custom_recipes",
  recipeOverrides: "repas_local_recipe_overrides",
  quantityOverrides: "repas_local_quantity_overrides",
  favorites: "repas_local_favorites",
  weekIdeas: "repas_local_week_ideas",
  sortPrefs: "repas_sort_prefs",
  foldPrefs: "repas_fold_prefs",
  customIngredients: "repas_local_custom_ingredients",
  cookedLog: "repas_local_cooked_log",
  hiddenSuggestions: "repas_local_hidden_suggestions",
  householdSettings: "repas_local_household_settings"
};

function lsGet(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}
function lsSet(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

/* ---------------------------------------------------------------------- */
/* Préférences de l'appareil (même en mode Supabase)                       */
/* ---------------------------------------------------------------------- */
function loadSortPrefs() {
  return lsGet(LS_KEYS.sortPrefs, null);
}
function saveSortPrefs(prefs) {
  // Stockage plein ou refusé : le tri fonctionne quand même, il n'est juste pas mémorisé.
  try { lsSet(LS_KEYS.sortPrefs, prefs); } catch (e) { console.info("Tri non mémorisé", e); }
}
function loadFoldPrefs() {
  return lsGet(LS_KEYS.foldPrefs, null);
}
function saveFoldPrefs(prefs) {
  try { lsSet(LS_KEYS.foldPrefs, prefs); } catch (e) { console.info("Rayons repliés non mémorisés", e); }
}

/* ---------------------------------------------------------------------- */
/* LocalStore                                                              */
/* ---------------------------------------------------------------------- */
const LocalStore = {
  // v0.6 : la bibliothèque est en base ; sans Supabase, seule la copie locale peut servir.
  async getLibraryStamp() { throw new Error("Bibliothèque disponible seulement avec Supabase"); },
  async getLibraryRecipes() { return null; },

  mode: "local",

  async init() {
    return { ready: true, mode: "local" };
  },
  async getSession() {
    return { id: "local-user", email: null };
  },
  async getProfile() {
    return lsGet(LS_KEYS.profile, null);
  },
  async saveProfile(profile) {
    lsSet(LS_KEYS.profile, profile);
    return profile;
  },
  async getFamily() {
    // En local, il n'y a pas de vraie notion de famille partagée.
    return null;
  },
  async createFamily() { throw new Error("La famille partagée nécessite Supabase (voir README)."); },
  async joinFamily() { throw new Error("La famille partagée nécessite Supabase (voir README)."); },
  async getFamilyMembers() { return []; },

  async getWeekSelections() {
    return lsGet(LS_KEYS.weekSelections, []);
  },
  async upsertWeekSelection(recipeId, servings) {
    const list = lsGet(LS_KEYS.weekSelections, []);
    const idx = list.findIndex(s => s.recipeId === recipeId);
    if (idx >= 0) list[idx].servings = servings;
    else list.push({ recipeId, servings, addedAt: new Date().toISOString() });
    lsSet(LS_KEYS.weekSelections, list);
    return list;
  },
  // Ingrédients remplacés pour cette fois (voir swap-logic.js).
  async setWeekSwaps(recipeId, swaps) {
    const list = lsGet(LS_KEYS.weekSelections, []);
    const sel = list.find(s => s.recipeId === recipeId);
    if (!sel) throw new Error("Cette recette n'est plus dans ta semaine.");
    sel.swaps = swaps;
    lsSet(LS_KEYS.weekSelections, list);
    return list;
  },
  async removeWeekSelection(recipeId) {
    let list = lsGet(LS_KEYS.weekSelections, []);
    list = list.filter(s => s.recipeId !== recipeId);
    lsSet(LS_KEYS.weekSelections, list);
    return list;
  },
  // v0.10 : retire un plat échu et le rend à l'appelant ; null s'il a déjà été traité.
  async claimWeekSelection(recipeId, before) {
    const list = lsGet(LS_KEYS.weekSelections, []);
    const sel = list.find(s => s.recipeId === recipeId && s.addedAt && s.addedAt < before);
    if (!sel) return null;
    lsSet(LS_KEYS.weekSelections, list.filter(s => s !== sel));
    return sel;
  },
  async restoreWeekSelection(sel) {
    const list = lsGet(LS_KEYS.weekSelections, []);
    if (!list.some(s => s.recipeId === sel.recipeId)) list.push(sel);
    lsSet(LS_KEYS.weekSelections, list);
  },

  async getWeekIdeas() {
    return lsGet(LS_KEYS.weekIdeas, []);
  },
  async addWeekIdea(templateId, items) {
    const list = lsGet(LS_KEYS.weekIdeas, []);
    list.push({ id: "idea-" + uid(), templateId, items, addedAt: new Date().toISOString() });
    lsSet(LS_KEYS.weekIdeas, list);
    return list;
  },
  async removeWeekIdea(id) {
    const list = lsGet(LS_KEYS.weekIdeas, []).filter(i => i.id !== id);
    lsSet(LS_KEYS.weekIdeas, list);
    return list;
  },
  async claimWeekIdea(id, before) {
    const list = lsGet(LS_KEYS.weekIdeas, []);
    const idea = list.find(i => i.id === id && i.addedAt && i.addedAt < before);
    if (!idea) return null;
    lsSet(LS_KEYS.weekIdeas, list.filter(i => i !== idea));
    return idea;
  },

  // Journal des cuissons (v0.5.4) : une entrée par clic « Cuisiné ».
  async getCookedLog() {
    return lsGet(LS_KEYS.cookedLog, []);
  },
  // `autoUndo` (v0.10) : de quoi annuler une déduction automatique, tant que personne n'a répondu.
  async addCookedEntry(kind, refId, autoUndo = null) {
    const list = lsGet(LS_KEYS.cookedLog, []);
    list.push({ id: "cook-" + uid(), kind, refId, cookedAt: new Date().toISOString(), autoUndo });
    lsSet(LS_KEYS.cookedLog, list);
    return list;
  },
  async removeCookedEntry(id) {
    const list = lsGet(LS_KEYS.cookedLog, []).filter(e => e.id !== id);
    lsSet(LS_KEYS.cookedLog, list);
    return list;
  },
  async confirmAutoCooked(id) {
    const list = lsGet(LS_KEYS.cookedLog, []).map(e => e.id === id ? { ...e, autoUndo: null } : e);
    lsSet(LS_KEYS.cookedLog, list);
    return list;
  },
  async takeAutoCooked(id) {
    const list = lsGet(LS_KEYS.cookedLog, []);
    const entry = list.find(e => e.id === id && e.autoUndo);
    if (!entry) return null;
    lsSet(LS_KEYS.cookedLog, list.filter(e => e !== entry));
    return entry;
  },

  // Réglages du foyer (v0.5.5) : { defaultServings: null | 1–12 }.
  async getHouseholdSettings() {
    return { defaultServings: null, ...lsGet(LS_KEYS.householdSettings, {}) };
  },
  async saveHouseholdSettings(settings) {
    const next = { defaultServings: settings.defaultServings ?? null };
    lsSet(LS_KEYS.householdSettings, next);
    return next;
  },

  async getOverrides() {
    return lsGet(LS_KEYS.overrides, { removed: [], manual: [] });
  },
  async addRemovedOverride(key) {
    const o = lsGet(LS_KEYS.overrides, { removed: [], manual: [] });
    if (!o.removed.includes(key)) o.removed.push(key);
    lsSet(LS_KEYS.overrides, o);
    return o;
  },
  // Décolle l'étiquette "retiré de la liste" — utilisé quand un article du
  // Frigo tombe à zéro, pour qu'il redevienne éligible à la liste de
  // courses la prochaine fois qu'une recette en a besoin.
  async removeRemovedOverride(key) {
    const o = lsGet(LS_KEYS.overrides, { removed: [], manual: [] });
    o.removed = o.removed.filter(k => k !== key);
    lsSet(LS_KEYS.overrides, o);
    return o;
  },
  async addManualItem(item) {
    const o = lsGet(LS_KEYS.overrides, { removed: [], manual: [] });
    o.manual.push(item);
    lsSet(LS_KEYS.overrides, o);
    return o;
  },
  async removeManualItem(id) {
    const o = lsGet(LS_KEYS.overrides, { removed: [], manual: [] });
    o.manual = o.manual.filter(m => m.id !== id);
    lsSet(LS_KEYS.overrides, o);
    return o;
  },

  // Stock réel du Frigo : map { [item_key]: {key, name, unit, qty} }.
  // addToFridge est cumulatif (additionne à l'existant), subtractFromFridge
  // supprime l'entrée si la quantité restante tombe à 0 ou moins.
  // ---- ingrédients ajoutés par l'utilisateur (v0.5.2) : [{ id, name, rayon, units }] ----
  async getCustomIngredients() {
    return lsGet(LS_KEYS.customIngredients, []);
  },
  async addCustomIngredient(ing) {
    const list = lsGet(LS_KEYS.customIngredients, []);
    if (!list.some((x) => x.name.toLowerCase() === ing.name.toLowerCase())) {
      list.push({ id: uid(), name: ing.name, rayon: ing.rayon, units: ing.units });
      lsSet(LS_KEYS.customIngredients, list);
    }
    return list;
  },
  async updateCustomIngredient(id, data) {
    const list = lsGet(LS_KEYS.customIngredients, []);
    const it = list.find((x) => x.id === id);
    if (it) { Object.assign(it, { name: data.name, rayon: data.rayon, units: data.units }); lsSet(LS_KEYS.customIngredients, list); }
    return list;
  },
  async removeCustomIngredient(id) {
    const list = lsGet(LS_KEYS.customIngredients, []).filter((x) => x.id !== id);
    lsSet(LS_KEYS.customIngredients, list);
    return list;
  },

  async getFridgeItems() {
    return lsGet(LS_KEYS.fridge, {});
  },
  async addToFridge(key, name, unit, qty) {
    const map = lsGet(LS_KEYS.fridge, {});
    const existing = map[key];
    const newQty = Math.round(((existing ? existing.qty : 0) + (qty || 0)) * 100) / 100;
    map[key] = { key, name, unit, qty: newQty, seenAt: new Date().toISOString(), frozen: false };
    lsSet(LS_KEYS.fridge, map);
    return map;
  },
  // v0.10 : confirmation ou congélation d'une ligne.
  async setFridgeState(key, state) {
    const map = lsGet(LS_KEYS.fridge, {});
    if (map[key]) map[key] = { ...map[key], ...state };
    lsSet(LS_KEYS.fridge, map);
    return map;
  },
  // v0.10 : annulation d'une déduction. La date et « congelé » de la ligne ne sont pas renouvelés.
  async restoreFridge(row) {
    const map = lsGet(LS_KEYS.fridge, {});
    const existing = map[row.key];
    map[row.key] = existing
      ? { ...existing, qty: Math.round((existing.qty + row.qty) * 100) / 100 }
      : { key: row.key, name: row.name, unit: row.unit, qty: row.qty, seenAt: row.seenAt, frozen: row.frozen };
    lsSet(LS_KEYS.fridge, map);
    return map;
  },
  async removeFridgeItem(key) {
    const map = lsGet(LS_KEYS.fridge, {});
    delete map[key];
    lsSet(LS_KEYS.fridge, map);
    return map;
  },
  async subtractFromFridge(key, qty) {
    const map = lsGet(LS_KEYS.fridge, {});
    if (!map[key]) return map;
    const newQty = Math.round((map[key].qty - (qty || 0)) * 100) / 100;
    if (newQty <= 0) delete map[key];
    else map[key] = { ...map[key], qty: newQty };
    lsSet(LS_KEYS.fridge, map);
    return map;
  },
  // Modifie nom/unité/quantité d'un article du Frigo. Comme la clé dépend
  // du nom+unité, un changement de l'un ou l'autre "renomme" l'article : on
  // fusionne (somme) avec un article existant de même nouvelle clé, s'il y
  // en a un.
  async updateFridgeItem(oldKey, name, unit, qty, frozen = false) {
    const map = lsGet(LS_KEYS.fridge, {});
    const newKey = normalizeKey(name, unit);
    delete map[oldKey];
    const existing = map[newKey];
    const finalQty = Math.round(((existing ? existing.qty : 0) + (qty || 0)) * 100) / 100;
    map[newKey] = { key: newKey, name, unit, qty: finalQty, seenAt: new Date().toISOString(), frozen };
    lsSet(LS_KEYS.fridge, map);
    return map;
  },

  async getCustomRecipes() {
    return lsGet(LS_KEYS.customRecipes, []);
  },
  async addCustomRecipe(recipe) {
    const list = lsGet(LS_KEYS.customRecipes, []);
    list.unshift({ ...recipe, isCustom: true });
    lsSet(LS_KEYS.customRecipes, list);
    return list;
  },
  async deleteCustomRecipe(id) {
    let list = lsGet(LS_KEYS.customRecipes, []);
    list = list.filter(r => r.id !== id);
    lsSet(LS_KEYS.customRecipes, list);
    return list;
  },
  async updateCustomRecipe(id, data) {
    const list = lsGet(LS_KEYS.customRecipes, []);
    const idx = list.findIndex(r => r.id === id);
    if (idx >= 0) list[idx] = { ...list[idx], ...data, id, isCustom: true };
    lsSet(LS_KEYS.customRecipes, list);
    return list;
  },
  async getRecipeOverrides() {
    return lsGet(LS_KEYS.recipeOverrides, {});
  },
  async saveRecipeOverride(recipeId, data) {
    const map = lsGet(LS_KEYS.recipeOverrides, {});
    map[recipeId] = data;
    lsSet(LS_KEYS.recipeOverrides, map);
    return map;
  },
  async deleteRecipeOverride(recipeId) {
    const map = lsGet(LS_KEYS.recipeOverrides, {});
    delete map[recipeId];
    lsSet(LS_KEYS.recipeOverrides, map);
    return map;
  },
  async importRecipeFromUrl() {
    throw new Error("L'import automatique depuis une URL nécessite Supabase (voir README.md). En attendant, tu peux créer la recette manuellement en copiant les infos.");
  },

  async getQuantityOverrides() {
    return lsGet(LS_KEYS.quantityOverrides, {});
  },
  async setQuantityOverride(key, qty, unit) {
    const map = lsGet(LS_KEYS.quantityOverrides, {});
    map[key] = { qty, unit };
    lsSet(LS_KEYS.quantityOverrides, map);
    return map;
  },
  async deleteQuantityOverride(key) {
    const map = lsGet(LS_KEYS.quantityOverrides, {});
    delete map[key];
    lsSet(LS_KEYS.quantityOverrides, map);
    return map;
  },
  async updateManualItem(id, data) {
    const o = lsGet(LS_KEYS.overrides, { removed: [], manual: [] });
    const idx = o.manual.findIndex(m => m.id === id);
    if (idx >= 0) o.manual[idx] = { ...o.manual[idx], ...data, id };
    lsSet(LS_KEYS.overrides, o);
    return o;
  },
  async getFavorites() {
    return lsGet(LS_KEYS.favorites, []);
  },
  async toggleFavorite(recipeId) {
    let list = lsGet(LS_KEYS.favorites, []);
    if (list.includes(recipeId)) list = list.filter(id => id !== recipeId);
    else list.push(recipeId);
    lsSet(LS_KEYS.favorites, list);
    return list;
  },

  // Recettes « Ne plus proposer » (v0.8) : liste d'identifiants.
  async getHiddenSuggestions() {
    return lsGet(LS_KEYS.hiddenSuggestions, []);
  },
  async hideSuggestion(recipeId) {
    const list = lsGet(LS_KEYS.hiddenSuggestions, []);
    if (!list.includes(recipeId)) list.push(recipeId);
    lsSet(LS_KEYS.hiddenSuggestions, list);
    return list;
  },
  async unhideSuggestion(recipeId) {
    const list = lsGet(LS_KEYS.hiddenSuggestions, []).filter(id => id !== recipeId);
    lsSet(LS_KEYS.hiddenSuggestions, list);
    return list;
  },

  subscribe() { /* pas de sync temps réel en local */ return () => {}; },

  // v0.9 : les notifications demandent Supabase.
  async savePushSubscription() {},
  async deletePushSubscription() {},
  async callNotify() { return { sent: 0 }; }
};

/* ---------------------------------------------------------------------- */
/* SupaStore                                                               */
/* ---------------------------------------------------------------------- */
function mapDbRecipeToApp(row) {
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle || "",
    baseServings: row.base_servings || 2,
    prepMinutes: row.prep_minutes || null,
    difficulty: row.difficulty || "Facile",
    kcal: row.kcal || null,
    tags: row.tags || [],
    emoji: row.emoji || "🍽️",
    sourceUrl: row.source_url || null,
    ingredients: row.ingredients || [],
    steps: row.steps || [],
    isCustom: true
  };
}

function mapDbOverrideToApp(row) {
  return {
    title: row.title,
    subtitle: row.subtitle || "",
    baseServings: row.base_servings || 2,
    prepMinutes: row.prep_minutes || null,
    difficulty: row.difficulty || "Facile",
    kcal: row.kcal || null,
    tags: row.tags || [],
    emoji: row.emoji || "🍽️",
    ingredients: row.ingredients || [],
    steps: row.steps || []
  };
}

function makeSupaStore(client) {
  let currentUserId = null;
  let currentFamilyId = null;

  return {
    mode: "supabase",
    client,

    async init() {
      const { data } = await client.auth.getSession();
      if (data.session) currentUserId = data.session.user.id;
      return { ready: true, mode: "supabase" };
    },

    async signUp({ email, password, firstName, lastName, birthdate }) {
      const { data, error } = await client.auth.signUp({ email, password });
      if (error) throw error;
      currentUserId = data.user.id;
      const { error: profErr } = await client.from("profiles").insert({
        id: data.user.id, first_name: firstName, last_name: lastName,
        email, birthdate: birthdate || null
      });
      if (profErr) throw profErr;
      return this.getProfile();
    },
    async signIn({ email, password }) {
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw error;
      currentUserId = data.user.id;
      return this.getProfile();
    },
    async signOut() {
      await client.auth.signOut();
      currentUserId = null;
      currentFamilyId = null;
    },
    async getSession() {
      const { data } = await client.auth.getSession();
      if (!data.session) return null;
      currentUserId = data.session.user.id;
      return { id: data.session.user.id, email: data.session.user.email };
    },

    async getProfile() {
      if (!currentUserId) return null;
      const { data, error } = await client.from("profiles").select("*").eq("id", currentUserId).single();
      if (error) return null;
      currentFamilyId = data.family_id;
      return data;
    },
    async saveProfile(profile) {
      // upsert (et pas update) : si le profil n'a jamais été créé — par
      // exemple parce que l'inscription a échoué avant cette étape la
      // première fois — ça le crée au lieu de ne rien faire silencieusement.
      const { data: userData } = await client.auth.getUser();
      const email = userData?.user?.email || null;
      const { error } = await client.from("profiles").upsert({
        id: currentUserId,
        first_name: profile.first_name,
        last_name: profile.last_name,
        email,
        birthdate: profile.birthdate || null
      }, { onConflict: "id" });
      if (error) throw error;
      return profile;
    },

    async getFamily() {
      if (!currentFamilyId) return null;
      const { data, error } = await client.from("families").select("*").eq("id", currentFamilyId).single();
      if (error) return null;
      return data;
    },
    async createFamily(name) {
      // Le code d'invitation est généré côté serveur (10 caractères) et le profil est rattaché dans la même opération.
      const { data, error } = await client.rpc("create_family", { p_name: name });
      if (error) throw error;
      currentFamilyId = data.id;
      return data;
    },
    async joinFamily(code) {
      const { data, error } = await client.rpc("join_family", { code });
      if (error) throw error;
      if (!data || !data.id) throw new Error("Code invalide");
      currentFamilyId = data.id;
      return data;
    },
    async getFamilyMembers() {
      if (!currentFamilyId) return [];
      const { data, error } = await client.from("profiles").select("*").eq("family_id", currentFamilyId);
      if (error) return [];
      return data;
    },

    async getWeekSelections() {
      if (!currentFamilyId) return [];
      const { data, error } = await client.from("weekly_selections").select("*").eq("family_id", currentFamilyId);
      if (error) return [];
      return data.map(d => ({ recipeId: d.recipe_id, servings: d.servings, swaps: d.swaps || [], addedAt: d.created_at }));
    },
    async upsertWeekSelection(recipeId, servings) {
      if (!currentFamilyId) throw new Error("Rejoins ou crée une famille dans l'onglet Mon compte.");
      const { error } = await client.from("weekly_selections").upsert({
        family_id: currentFamilyId, recipe_id: recipeId, servings, added_by: currentUserId
      }, { onConflict: "family_id,recipe_id" });
      if (error) throw error;
      return this.getWeekSelections();
    },
    async setWeekSwaps(recipeId, swaps) {
      if (!currentFamilyId) throw new Error("Rejoins ou crée une famille dans l'onglet Mon compte.");
      const { data, error } = await client.from("weekly_selections").update({ swaps })
        .eq("family_id", currentFamilyId).eq("recipe_id", recipeId).select("recipe_id");
      if (error) throw error;
      if (!data.length) throw new Error("Cette recette n'est plus dans ta semaine.");
      return this.getWeekSelections();
    },
    async removeWeekSelection(recipeId) {
      if (!currentFamilyId) return [];
      await client.from("weekly_selections").delete()
        .eq("family_id", currentFamilyId).eq("recipe_id", recipeId);
      return this.getWeekSelections();
    },
    // v0.10 : la suppression sert de verrou, un seul téléphone reçoit la ligne.
    async claimWeekSelection(recipeId, before) {
      if (!currentFamilyId) return null;
      const { data, error } = await client.from("weekly_selections").delete()
        .eq("family_id", currentFamilyId).eq("recipe_id", recipeId).lt("created_at", before).select("*");
      if (error) throw error;
      const d = data[0];
      return d ? { recipeId: d.recipe_id, servings: d.servings, swaps: d.swaps || [], addedAt: d.created_at } : null;
    },
    async restoreWeekSelection(sel) {
      if (!currentFamilyId) return;
      const { error } = await client.from("weekly_selections").upsert({
        family_id: currentFamilyId, recipe_id: sel.recipeId, servings: sel.servings,
        swaps: sel.swaps || [], added_by: currentUserId, created_at: sel.addedAt
      }, { onConflict: "family_id,recipe_id", ignoreDuplicates: true });
      if (error) throw error;
    },

    async getWeekIdeas() {
      if (!currentFamilyId) return [];
      const { data, error } = await client.from("week_ideas").select("*")
        .eq("family_id", currentFamilyId).order("created_at", { ascending: true });
      if (error) return [];
      return data.map(d => ({ id: d.id, templateId: d.template_id, items: d.items || [], addedAt: d.created_at }));
    },
    async addWeekIdea(templateId, items) {
      if (!currentFamilyId) throw new Error("Rejoins ou crée une famille dans l'onglet Mon compte.");
      const { error } = await client.from("week_ideas").insert({
        family_id: currentFamilyId, template_id: templateId, items, added_by: currentUserId
      });
      if (error) throw error;
      return this.getWeekIdeas();
    },
    async removeWeekIdea(id) {
      if (!currentFamilyId) return [];
      await client.from("week_ideas").delete().eq("family_id", currentFamilyId).eq("id", id);
      return this.getWeekIdeas();
    },
    async claimWeekIdea(id, before) {
      if (!currentFamilyId) return null;
      const { data, error } = await client.from("week_ideas").delete()
        .eq("family_id", currentFamilyId).eq("id", id).lt("created_at", before).select("*");
      if (error) throw error;
      const d = data[0];
      return d ? { id: d.id, templateId: d.template_id, items: d.items || [], addedAt: d.created_at } : null;
    },

    // Journal des cuissons (v0.5.4). Table absente ou erreur de lecture : journal vide (l'app
    // fonctionne sans). L'ajout et le retrait signalent l'erreur à l'appelant.
    async getCookedLog() {
      if (!currentFamilyId) return [];
      const { data, error } = await client.from("cooked_log").select("id, kind, ref_id, cooked_at, auto_undo")
        .eq("family_id", currentFamilyId).order("cooked_at", { ascending: true });
      if (error) { console.info("Journal des cuissons indisponible", error); return []; }
      return data.map(d => ({ id: d.id, kind: d.kind, refId: d.ref_id, cookedAt: d.cooked_at, autoUndo: d.auto_undo }));
    },
    async addCookedEntry(kind, refId, autoUndo = null) {
      if (!currentFamilyId) throw new Error("Rejoins ou crée une famille dans l'onglet Mon compte.");
      const row = { family_id: currentFamilyId, kind, ref_id: refId };
      if (autoUndo) row.auto_undo = autoUndo;
      const { error } = await client.from("cooked_log").insert(row);
      if (error) throw error;
      return this.getCookedLog();
    },
    async removeCookedEntry(id) {
      if (!currentFamilyId) return [];
      const { error } = await client.from("cooked_log").delete().eq("family_id", currentFamilyId).eq("id", id);
      if (error) throw error;
      return this.getCookedLog();
    },
    async confirmAutoCooked(id) {
      if (!currentFamilyId) return [];
      const { error } = await client.from("cooked_log").update({ auto_undo: null })
        .eq("family_id", currentFamilyId).eq("id", id);
      if (error) throw error;
      return this.getCookedLog();
    },
    async takeAutoCooked(id) {
      if (!currentFamilyId) return null;
      const { data, error } = await client.from("cooked_log").delete()
        .eq("family_id", currentFamilyId).eq("id", id).not("auto_undo", "is", null).select("*");
      if (error) throw error;
      const d = data[0];
      return d ? { id: d.id, kind: d.kind, refId: d.ref_id, cookedAt: d.cooked_at, autoUndo: d.auto_undo } : null;
    },

    // Réglages du foyer (v0.5.5), table family_settings. Table absente ou erreur de lecture :
    // réglages par défaut (l'app fonctionne sans). L'enregistrement signale l'erreur à l'appelant.
    async getHouseholdSettings() {
      const empty = { defaultServings: null };
      if (!currentFamilyId) return empty;
      const { data, error } = await client.from("family_settings").select("default_servings")
        .eq("family_id", currentFamilyId).maybeSingle();
      if (error) { console.info("Réglages du foyer indisponibles", error); return empty; }
      return { defaultServings: data ? data.default_servings : null };
    },
    async saveHouseholdSettings(settings) {
      if (!currentFamilyId) throw new Error("Rejoins ou crée une famille dans l'onglet Mon compte.");
      const { error } = await client.from("family_settings").upsert({
        family_id: currentFamilyId,
        default_servings: settings.defaultServings ?? null,
        updated_at: new Date().toISOString()
      }, { onConflict: "family_id" });
      if (error) throw error;
      return this.getHouseholdSettings();
    },

    async getOverrides() {
      if (!currentFamilyId) return { removed: [], manual: [] };
      const { data, error } = await client.from("list_overrides").select("*").eq("family_id", currentFamilyId);
      if (error) return { removed: [], manual: [] };
      return {
        removed: data.filter(d => d.action === "removed").map(d => d.item_key),
        manual: data.filter(d => d.action === "manual").map(d => ({ id: d.item_key, name: d.name, qty: d.qty, unit: d.unit }))
      };
    },
    async addRemovedOverride(key) {
      if (!currentFamilyId) return;
      const { error } = await client.from("list_overrides").upsert({
        family_id: currentFamilyId, item_key: key, action: "removed"
      }, { onConflict: "family_id,item_key" });
      if (error) throw error;
      return this.getOverrides();
    },
    // Décolle l'étiquette "retiré de la liste" — utilisé quand un article du
    // Frigo tombe à zéro, pour qu'il redevienne éligible à la liste de
    // courses la prochaine fois qu'une recette en a besoin.
    async removeRemovedOverride(key) {
      if (!currentFamilyId) return;
      const { error } = await client.from("list_overrides").delete()
        .eq("family_id", currentFamilyId).eq("item_key", key).eq("action", "removed");
      if (error) throw error;
      return this.getOverrides();
    },
    async addManualItem(item) {
      if (!currentFamilyId) throw new Error("Rejoins ou crée une famille dans l'onglet Mon compte.");
      const { error } = await client.from("list_overrides").insert({
        family_id: currentFamilyId, item_key: item.id, action: "manual",
        name: item.name, qty: item.qty, unit: item.unit
      });
      if (error) throw error;
      return this.getOverrides();
    },
    async removeManualItem(id) {
      if (!currentFamilyId) return;
      const { error } = await client.from("list_overrides").delete()
        .eq("family_id", currentFamilyId).eq("item_key", id);
      if (error) throw error;
      return this.getOverrides();
    },

    // Stock réel du Frigo, calqué sur le pattern de quantity_overrides.
    // addToFridge est cumulatif ; subtractFromFridge supprime la ligne si
    // la quantité restante tombe à 0 ou moins.
    // ---- ingrédients ajoutés par l'utilisateur (v0.5.2), partagés par la famille ----
    async getCustomIngredients() {
      if (!currentFamilyId) return [];
      const { data, error } = await client.from("custom_ingredients").select("*").eq("family_id", currentFamilyId).order("name");
      if (error) return [];
      return data.map((r) => ({ id: r.id, name: r.name, rayon: r.rayon, units: r.units || [] }));
    },
    async addCustomIngredient(ing) {
      if (!currentFamilyId) throw new Error("Rejoins ou crée une famille dans l'onglet Mon compte.");
      const { error } = await client.from("custom_ingredients").upsert(
        { family_id: currentFamilyId, name: ing.name, rayon: ing.rayon, units: ing.units },
        { onConflict: "family_id,name", ignoreDuplicates: true });
      if (error) throw error;
      return this.getCustomIngredients();
    },
    async updateCustomIngredient(id, data) {
      if (!currentFamilyId) throw new Error("Rejoins ou crée une famille dans l'onglet Mon compte.");
      const { error } = await client.from("custom_ingredients")
        .update({ name: data.name, rayon: data.rayon, units: data.units }).eq("id", id).eq("family_id", currentFamilyId);
      if (error) throw error;
      return this.getCustomIngredients();
    },
    async removeCustomIngredient(id) {
      if (!currentFamilyId) return [];
      await client.from("custom_ingredients").delete().eq("id", id).eq("family_id", currentFamilyId);
      return this.getCustomIngredients();
    },

    async getFridgeItems() {
      if (!currentFamilyId) return {};
      const { data, error } = await client.from("fridge_items").select("*").eq("family_id", currentFamilyId);
      if (error) return {};
      const map = {};
      data.forEach((row) => {
        map[row.item_key] = { key: row.item_key, name: row.name, unit: row.unit, qty: Number(row.qty), seenAt: row.seen_at, frozen: !!row.frozen };
      });
      return map;
    },
    async addToFridge(key, name, unit, qty) {
      if (!currentFamilyId) throw new Error("Rejoins ou crée une famille dans l'onglet Mon compte.");
      const current = await this.getFridgeItems();
      const existing = current[key];
      const newQty = Math.round(((existing ? existing.qty : 0) + (qty || 0)) * 100) / 100;
      const { error } = await client.from("fridge_items").upsert({
        family_id: currentFamilyId, item_key: key, name, unit, qty: newQty,
        seen_at: new Date().toISOString(), frozen: false
      }, { onConflict: "family_id,item_key" });
      if (error) throw error;
      return this.getFridgeItems();
    },
    async setFridgeState(key, state) {
      if (!currentFamilyId) return {};
      const patch = {};
      if ("seenAt" in state) patch.seen_at = state.seenAt;
      if ("frozen" in state) patch.frozen = state.frozen;
      const { error } = await client.from("fridge_items").update(patch).eq("family_id", currentFamilyId).eq("item_key", key);
      if (error) throw error;
      return this.getFridgeItems();
    },
    async restoreFridge(row) {
      if (!currentFamilyId) return {};
      const existing = (await this.getFridgeItems())[row.key];
      const { error } = existing
        ? await client.from("fridge_items").update({ qty: Math.round((existing.qty + row.qty) * 100) / 100 })
            .eq("family_id", currentFamilyId).eq("item_key", row.key)
        : await client.from("fridge_items").insert({
            family_id: currentFamilyId, item_key: row.key, name: row.name, unit: row.unit, qty: row.qty,
            seen_at: row.seenAt || new Date().toISOString(), frozen: !!row.frozen
          });
      if (error) throw error;
      return this.getFridgeItems();
    },
    async removeFridgeItem(key) {
      if (!currentFamilyId) return {};
      const { error } = await client.from("fridge_items").delete().eq("family_id", currentFamilyId).eq("item_key", key);
      if (error) throw error;
      return this.getFridgeItems();
    },
    async subtractFromFridge(key, qty) {
      if (!currentFamilyId) return {};
      const current = await this.getFridgeItems();
      const existing = current[key];
      if (!existing) return current;
      const newQty = Math.round((existing.qty - (qty || 0)) * 100) / 100;
      if (newQty <= 0) {
        await client.from("fridge_items").delete().eq("family_id", currentFamilyId).eq("item_key", key);
      } else {
        const { error } = await client.from("fridge_items").update({ qty: newQty }).eq("family_id", currentFamilyId).eq("item_key", key);
        if (error) throw error;
      }
      return this.getFridgeItems();
    },
    // Modifie nom/unité/quantité d'un article du Frigo. Comme la clé dépend
    // du nom+unité, un changement de l'un ou l'autre "renomme" l'article :
    // on fusionne (somme) avec un article existant de même nouvelle clé,
    // s'il y en a un.
    async updateFridgeItem(oldKey, name, unit, qty, frozen = false) {
      if (!currentFamilyId) return {};
      const newKey = normalizeKey(name, unit);
      // Une ligne modifiée a été regardée : elle est datée d'aujourd'hui.
      const seen = { seen_at: new Date().toISOString(), frozen };
      if (newKey === oldKey) {
        const { error } = await client.from("fridge_items")
          .update({ name, unit, qty, ...seen }).eq("family_id", currentFamilyId).eq("item_key", oldKey);
        if (error) throw error;
        return this.getFridgeItems();
      }
      const current = await this.getFridgeItems();
      const existing = current[newKey];
      const finalQty = Math.round(((existing ? existing.qty : 0) + (qty || 0)) * 100) / 100;
      // On écrit d'abord la nouvelle ligne : si l'écriture échoue, l'ancienne reste intacte.
      const { error } = await client.from("fridge_items").upsert({
        family_id: currentFamilyId, item_key: newKey, name, unit, qty: finalQty, ...seen
      }, { onConflict: "family_id,item_key" });
      if (error) throw error;
      const { error: delError } = await client.from("fridge_items").delete()
        .eq("family_id", currentFamilyId).eq("item_key", oldKey);
      if (delError) throw delError;
      return this.getFridgeItems();
    },

    async getCustomRecipes() {
      if (!currentFamilyId) return [];
      const { data, error } = await client.from("custom_recipes").select("*")
        .eq("family_id", currentFamilyId).order("created_at", { ascending: false });
      if (error) return [];
      return data.map(mapDbRecipeToApp);
    },
    async addCustomRecipe(recipe) {
      if (!currentFamilyId) throw new Error("Rejoins ou crée une famille dans l'onglet Mon compte pour ajouter des recettes.");
      const { error } = await client.from("custom_recipes").insert({
        family_id: currentFamilyId,
        title: recipe.title,
        subtitle: recipe.subtitle,
        base_servings: recipe.baseServings,
        prep_minutes: recipe.prepMinutes,
        difficulty: recipe.difficulty,
        kcal: recipe.kcal,
        tags: recipe.tags,
        emoji: recipe.emoji,
        source_url: recipe.sourceUrl || null,
        ingredients: recipe.ingredients,
        steps: recipe.steps,
        created_by: currentUserId
      });
      if (error) throw error;
      return this.getCustomRecipes();
    },
    async deleteCustomRecipe(id) {
      if (!currentFamilyId) return [];
      await client.from("custom_recipes").delete().eq("id", id).eq("family_id", currentFamilyId);
      return this.getCustomRecipes();
    },
    async updateCustomRecipe(id, data) {
      if (!currentFamilyId) throw new Error("Rejoins ou crée une famille dans l'onglet Mon compte.");
      const { error } = await client.from("custom_recipes").update({
        title: data.title, subtitle: data.subtitle, base_servings: data.baseServings,
        prep_minutes: data.prepMinutes, difficulty: data.difficulty, kcal: data.kcal,
        tags: data.tags, emoji: data.emoji, ingredients: data.ingredients, steps: data.steps
      }).eq("id", id).eq("family_id", currentFamilyId);
      if (error) throw error;
      return this.getCustomRecipes();
    },
    async getRecipeOverrides() {
      if (!currentFamilyId) return {};
      const { data, error } = await client.from("recipe_overrides").select("*").eq("family_id", currentFamilyId);
      if (error) return {};
      const map = {};
      data.forEach((row) => { map[row.recipe_id] = mapDbOverrideToApp(row); });
      return map;
    },
    async saveRecipeOverride(recipeId, data) {
      if (!currentFamilyId) throw new Error("Rejoins ou crée une famille dans l'onglet Mon compte.");
      const { error } = await client.from("recipe_overrides").upsert({
        family_id: currentFamilyId, recipe_id: recipeId,
        title: data.title, subtitle: data.subtitle, base_servings: data.baseServings,
        prep_minutes: data.prepMinutes, difficulty: data.difficulty, kcal: data.kcal,
        tags: data.tags, emoji: data.emoji, ingredients: data.ingredients, steps: data.steps
      }, { onConflict: "family_id,recipe_id" });
      if (error) throw error;
      return this.getRecipeOverrides();
    },
    async deleteRecipeOverride(recipeId) {
      if (!currentFamilyId) return {};
      await client.from("recipe_overrides").delete().eq("family_id", currentFamilyId).eq("recipe_id", recipeId);
      return this.getRecipeOverrides();
    },

    // ------------------------------------------------ bibliothèque (v0.6, table library_recipes)
    // Lecture ouverte (connecté ou non). Date de dernière modification : sert à la copie locale.
    async getLibraryStamp() {
      const { data, error } = await client.from("library_recipes")
        .select("updated_at").order("updated_at", { ascending: false }).limit(1);
      if (error) throw error;
      return data && data[0] ? data[0].updated_at : null;
    },
    async getLibraryRecipes() {
      const { data, error } = await client.from("library_recipes").select("*").order("number");
      if (error) throw error;
      return data.map(mapLibraryRow);
    },
    // Modification depuis l'app : réservée aux membres du foyer (policy RLS).
    // Une modification refusée par la base ne renvoie aucune ligne, sans erreur : on la signale.
    async updateLibraryRecipe(recipeId, data) {
      if (!currentFamilyId) throw new Error("Rejoins ou crée une famille dans l'onglet Mon compte.");
      const { data: rows, error } = await client.from("library_recipes").update({
        title: data.title, subtitle: data.subtitle, base_servings: data.baseServings,
        prep_minutes: data.prepMinutes, difficulty: data.difficulty, kcal: data.kcal,
        tags: data.tags, emoji: data.emoji, ingredients: data.ingredients, steps: data.steps,
        updated_by: currentUserId
      }).eq("id", recipeId).select("*");
      if (error) throw error;
      if (!rows || !rows.length) throw new Error("Modification de la bibliothèque refusée pour ce compte.");
      return { recipe: mapLibraryRow(rows[0]), stamp: rows[0].updated_at };
    },
    async importRecipeFromUrl(url) {
      const { data, error } = await client.functions.invoke("import-recipe", { body: { url } });
      if (error) throw new Error(error.message || "Échec de l'import.");
      if (data && data.error) throw new Error(data.error);
      return data;
    },

    async getQuantityOverrides() {
      if (!currentFamilyId) return {};
      const { data, error } = await client.from("quantity_overrides").select("*").eq("family_id", currentFamilyId);
      if (error) return {};
      const map = {};
      data.forEach((row) => { map[row.item_key] = { qty: Number(row.qty), unit: row.unit }; });
      return map;
    },
    async setQuantityOverride(key, qty, unit) {
      if (!currentFamilyId) throw new Error("Rejoins ou crée une famille dans l'onglet Mon compte.");
      const { error } = await client.from("quantity_overrides").upsert({
        family_id: currentFamilyId, item_key: key, qty, unit
      }, { onConflict: "family_id,item_key" });
      if (error) throw error;
      return this.getQuantityOverrides();
    },
    async deleteQuantityOverride(key) {
      if (!currentFamilyId) return {};
      const { error } = await client.from("quantity_overrides").delete().eq("family_id", currentFamilyId).eq("item_key", key);
      if (error) throw error;
      return this.getQuantityOverrides();
    },
    async updateManualItem(id, data) {
      if (!currentFamilyId) throw new Error("Rejoins ou crée une famille dans l'onglet Mon compte.");
      const { error } = await client.from("list_overrides").update({
        name: data.name, qty: data.qty, unit: data.unit
      }).eq("family_id", currentFamilyId).eq("item_key", id).eq("action", "manual");
      if (error) throw error;
      return this.getOverrides();
    },
    async getFavorites() {
      if (!currentFamilyId) return [];
      const { data, error } = await client.from("favorites").select("recipe_id").eq("family_id", currentFamilyId);
      if (error) return [];
      return data.map(d => d.recipe_id);
    },
    async toggleFavorite(recipeId) {
      if (!currentFamilyId) throw new Error("Rejoins ou crée une famille dans l'onglet Mon compte.");
      const current = await this.getFavorites();
      if (current.includes(recipeId)) {
        await client.from("favorites").delete().eq("family_id", currentFamilyId).eq("recipe_id", recipeId);
      } else {
        await client.from("favorites").insert({ family_id: currentFamilyId, recipe_id: recipeId });
      }
      return this.getFavorites();
    },

    // ---- notifications (v0.9) ----
    async savePushSubscription(row) {
      const { error } = await client.from("push_subscriptions")
        .upsert({ ...row, user_id: currentUserId }, { onConflict: "endpoint" });
      if (error) throw error;
    },
    async deletePushSubscription(endpoint) {
      const { error } = await client.from("push_subscriptions").delete().eq("endpoint", endpoint);
      if (error) throw error;
    },
    // fetch direct plutôt que client.functions.invoke : `keepalive` laisse l'envoi se terminer
    // même si l'app passe en arrière-plan.
    async callNotify(body) {
      const { data } = await client.auth.getSession();
      if (!data.session) throw new Error("non_connecte");
      const cfg = window.APP_CONFIG;
      const res = await fetch(`${cfg.supabaseUrl}/functions/v1/notify-list`, {
        method: "POST",
        keepalive: true,
        headers: {
          Authorization: `Bearer ${data.session.access_token}`,
          apikey: cfg.supabaseAnonKey,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(result.error || `erreur ${res.status}`);
      return result;
    },

    // Recettes « Ne plus proposer » (v0.8), table hidden_suggestions. Table absente ou erreur de
    // lecture : aucune (l'app fonctionne sans). L'écriture signale l'erreur à l'appelant.
    async getHiddenSuggestions() {
      if (!currentFamilyId) return [];
      const { data, error } = await client.from("hidden_suggestions").select("recipe_id")
        .eq("family_id", currentFamilyId);
      if (error) { console.info("Recettes écartées indisponibles", error); return []; }
      return data.map(d => d.recipe_id);
    },
    async hideSuggestion(recipeId) {
      if (!currentFamilyId) throw new Error("Rejoins ou crée une famille dans l'onglet Mon compte.");
      const { error } = await client.from("hidden_suggestions")
        .upsert({ family_id: currentFamilyId, recipe_id: recipeId }, { onConflict: "family_id,recipe_id" });
      if (error) throw error;
      return this.getHiddenSuggestions();
    },
    async unhideSuggestion(recipeId) {
      if (!currentFamilyId) return [];
      const { error } = await client.from("hidden_suggestions").delete()
        .eq("family_id", currentFamilyId).eq("recipe_id", recipeId);
      if (error) throw error;
      return this.getHiddenSuggestions();
    },

    subscribe(callback) {
      if (!currentFamilyId) return () => {};
      const channel = client.channel("family-" + currentFamilyId)
        .on("postgres_changes", { event: "*", schema: "public", table: "weekly_selections", filter: `family_id=eq.${currentFamilyId}` }, callback)
        .on("postgres_changes", { event: "*", schema: "public", table: "week_ideas", filter: `family_id=eq.${currentFamilyId}` }, callback)
        .on("postgres_changes", { event: "*", schema: "public", table: "list_overrides", filter: `family_id=eq.${currentFamilyId}` }, callback)
        .on("postgres_changes", { event: "*", schema: "public", table: "fridge_items", filter: `family_id=eq.${currentFamilyId}` }, callback)
        .on("postgres_changes", { event: "*", schema: "public", table: "custom_recipes", filter: `family_id=eq.${currentFamilyId}` }, callback)
        .on("postgres_changes", { event: "*", schema: "public", table: "recipe_overrides", filter: `family_id=eq.${currentFamilyId}` }, callback)
        .on("postgres_changes", { event: "*", schema: "public", table: "quantity_overrides", filter: `family_id=eq.${currentFamilyId}` }, callback)
        .on("postgres_changes", { event: "*", schema: "public", table: "favorites", filter: `family_id=eq.${currentFamilyId}` }, callback)
        .on("postgres_changes", { event: "*", schema: "public", table: "custom_ingredients", filter: `family_id=eq.${currentFamilyId}` }, callback)
        .subscribe();
      // Canal séparé pour le journal des cuissons : si la table manquait au flux temps réel,
      // la synchro des autres tables continuerait de fonctionner.
      const cookedChannel = client.channel("family-cooked-" + currentFamilyId)
        .on("postgres_changes", { event: "*", schema: "public", table: "cooked_log", filter: `family_id=eq.${currentFamilyId}` }, callback)
        .subscribe();
      // Réglages du foyer (v0.5.5) : canal séparé aussi, tant que la table peut manquer.
      const settingsChannel = client.channel("family-settings-" + currentFamilyId)
        .on("postgres_changes", { event: "*", schema: "public", table: "family_settings", filter: `family_id=eq.${currentFamilyId}` }, callback)
        .subscribe();
      // « Ne plus proposer » (v0.8) : canal séparé, pour la même raison.
      const hiddenChannel = client.channel("family-hidden-" + currentFamilyId)
        .on("postgres_changes", { event: "*", schema: "public", table: "hidden_suggestions", filter: `family_id=eq.${currentFamilyId}` }, callback)
        .subscribe();
      return () => [channel, cookedChannel, settingsChannel, hiddenChannel].forEach(c => client.removeChannel(c));
    }
  };
}

function createStore() {
  const cfg = window.APP_CONFIG || {};
  const configured = cfg.supabaseUrl && cfg.supabaseUrl !== "REPLACE_ME" &&
    cfg.supabaseAnonKey && cfg.supabaseAnonKey !== "REPLACE_ME";
  if (configured && window.supabase) {
    const client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
    return makeSupaStore(client);
  }
  return LocalStore;
}

export { createStore, loadSortPrefs, saveSortPrefs, loadFoldPrefs, saveFoldPrefs };
