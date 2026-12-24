/**
 * fridge-ideas.js — v0.5.1 (vide-frigo interactif)
 *
 * Regroupe tout ce qui concerne les « idées vide-frigo » :
 *  - FRIDGE_TEMPLATES : les 11 gabarits (8 d'origine + wrap, riz sauté, tartine/pizza)
 *  - ideaContributions : ce qu'une idée ajoute au besoin de la liste de courses
 *  - ideasData / ideasComputed / ideasMethods : fragments injectés dans app.js
 *    (spread dans data(), computed et methods)
 *
 * Règles actées (document de validation) :
 *  - une idée apparaît dans « Ma semaine » comme une recette, avec « 🍳 Cuisiné »
 *  - le stock du Frigo n'est déduit qu'au clic « Cuisiné », jamais à l'ajout
 *  - quantité par défaut = tout l'article, corrigeable
 *  - la même idée peut être ajoutée plusieurs fois
 *  - les basiques (sel, huile…) sont exclus
 *  - la liste de courses n'est alimentée que par un ingrédient absent du Frigo
 *    ou par la part qui dépasse le stock (le Frigo est soustrait par
 *    shoppingListRaw, comme pour les recettes)
 */

import { normalizeKey, formatQty, categorizeIngredient } from './utils.js';
import { isBasicLine } from './recipe-lines.js';
import { toBase, stockKey } from './units-logic.js';
import { resolveIngredient, getIngredient, templateAcceptsType, canonicalName, unitOptionsFor, defaultUnitFor } from './ingredients-ref.js';

export const MAX_IDEAS = 5;

const round2 = (n) => Math.round(n * 100) / 100;

// "suits" référence les rayons (mêmes noms que categorizeIngredient). Depuis la v0.5.2 c'est
// un simple repli : le filtrage se fait par type d'ingrédient (TEMPLATE_TYPES, ingredients-data.js).
export const FRIDGE_TEMPLATES = [
  { id: "tpl-soupe", emoji: "🍲", title: "Soupe improvisée",
    method: "Fais revenir les légumes du Frigo, couvre d'eau ou de bouillon, laisse mijoter 20 min, mixe (ou pas). Assaisonne selon ton goût.",
    suits: ["Fruits & légumes"] },
  { id: "tpl-poelee", emoji: "🥘", title: "Poêlée du Frigo",
    method: "Coupe tout en petits morceaux, fais revenir à la poêle avec un filet d'huile, ajoute les protéines en dernier pour qu'elles ne soient pas trop cuites.",
    suits: ["Fruits & légumes", "Viandes & poissons"] },
  { id: "tpl-salade", emoji: "🥗", title: "Salade composée maison",
    method: "Mélange les crudités et restes cuits froids, ajoute une protéine (œuf, poulet, fromage), assaisonne d'une vinaigrette maison.",
    suits: ["Fruits & légumes", "Viandes & poissons", "Produits laitiers & œufs"] },
  { id: "tpl-omelette", emoji: "🍳", title: "Omelette ou quiche vide-frigo",
    method: "Bats des œufs, incorpore tes restes de légumes/fromage/viande coupés petit, cuis à la poêle ou au four dans un moule à tarte (avec ou sans pâte).",
    suits: ["Produits laitiers & œufs", "Fruits & légumes", "Viandes & poissons"] },
  { id: "tpl-wok", emoji: "🥡", title: "Wok minute",
    method: "Coupe tout en lamelles, saisis à feu vif dans un wok ou une grande poêle avec un peu d'huile, sauce soja et gingembre si tu en as.",
    suits: ["Fruits & légumes", "Viandes & poissons"] },
  { id: "tpl-gratin", emoji: "🧀", title: "Gratin vide-frigo",
    method: "Dispose tes restes de légumes/féculents dans un plat, nappe de béchamel ou de crème, parsème de fromage râpé, enfourne 20-25 min à 200°C.",
    suits: ["Fruits & légumes", "Épicerie & féculents", "Produits laitiers & œufs"] },
  { id: "tpl-bouillon", emoji: "🍜", title: "Bouillon + nouilles",
    method: "Porte un bouillon à ébullition, ajoute des nouilles, puis tes restes de légumes et de viande coupés fin en fin de cuisson.",
    suits: ["Épicerie & féculents", "Fruits & légumes", "Viandes & poissons"] },
  { id: "tpl-julienne", emoji: "🥕", title: "Julienne de légumes sautée",
    method: "Coupe tes légumes en fins bâtonnets, fais-les sauter rapidement à la poêle avec un filet d'huile d'olive, sers en accompagnement ou avec des céréales.",
    suits: ["Fruits & légumes"] },
  // Nouveaux gabarits (v0.5.1)
  { id: "tpl-wrap", emoji: "🌯", title: "Wrap ou tortilla vide-frigo",
    method: "Garnis une tortilla ou galette de blé de tes restes (crudités, protéine, sauce), roule et sers froid ou passé 2 min à la poêle.",
    suits: ["Fruits & légumes", "Viandes & poissons", "Produits laitiers & œufs"] },
  { id: "tpl-riz", emoji: "🍚", title: "Riz sauté vide-frigo",
    method: "Fais revenir un reste de riz cuit à la poêle avec un œuf battu, tes légumes et une protéine, assaisonne de sauce soja.",
    suits: ["Épicerie & féculents", "Fruits & légumes", "Viandes & poissons"] },
  { id: "tpl-tartine", emoji: "🍕", title: "Tartine ou pizza vide-frigo",
    method: "Sur du pain ou une pâte à pizza, dispose tes restes de légumes/fromage/charcuterie, enfourne quelques minutes jusqu'à ce que ça gratine.",
    suits: ["Épicerie & féculents", "Fruits & légumes", "Produits laitiers & œufs"] }
];

function templateById(id) {
  return FRIDGE_TEMPLATES.find(t => t.id === id) || null;
}

// Besoin ajouté à la liste de courses par les idées de la semaine, au même
// format que les ingrédients de recettes. Le stock du Frigo est soustrait
// plus loin (shoppingListRaw) : seul le manque apparaîtra réellement.
/**
 * Un article du Frigo convient-il à un gabarit ?
 * Type connu du référentiel -> matrice type x gabarit (basiques jamais acceptés).
 * Ingrédient inconnu -> repli sur l'ancien filtrage par rayon (« suits »).
 * Renvoie le type (ou le rayon de repli) qui convient, ou null.
 */
export function templateFitKey(tpl, item) {
  const r = resolveIngredient(item.name);
  if (r.ingredient && r.status !== 'ambiguous') {
    const ing = getIngredient(r.ingredient);
    return ing && templateAcceptsType(tpl.id, ing.type) ? ing.type : null;
  }
  const cat = categorizeIngredient(item.name);
  return tpl.suits.includes(cat) ? cat : null;
}

export function ideaContributions(weekIdeas) {
  const out = [];
  for (const idea of weekIdeas || []) {
    const tpl = templateById(idea.templateId);
    const title = tpl ? tpl.title : "Idée vide-frigo";
    for (const it of idea.items || []) {
      const qty = Number(it.qty) || 0;
      if (qty <= 0) continue; // quantité inconnue : rien à acheter
      const c = it.unit ? toBase(it.name, it.unit, qty) : { unit: "", qty };
      out.push({
        key: it.unit ? stockKey(it.name, it.unit) : it.key, name: it.name, unit: c.unit, qty: c.qty,
        source: { recipeId: "idea-" + idea.id, recipeTitle: title }
      });
    }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Fragments Vue                                                        */
/* ------------------------------------------------------------------ */

export function ideasData() {
  return {
    weekIdeas: [],        // [{ id, templateId, items: [{ key, name, unit, qty }] }]
    templateSel: {},      // { [clé Frigo]: { qty: "250" } } — présent = coché
    templateExtras: [],   // ingrédients hors Frigo : [{ key, name, unit, qty }]
    extraName: "",
    extraQty: "",
    extraUnit: "g"
  };
}

export const ideasComputed = {
  weekCount() {
    return this.weekSelections.length + this.weekIdeas.length;
  },
  templateSelectedCount() {
    return Object.keys(this.templateSel).length + this.templateExtras.length;
  }
};

export const ideasMethods = {
  qtyText(qty, unit) {
    return unit ? formatQty(qty, unit) : String(qty);
  },

  async refreshWeekIdeas() {
    this.weekIdeas = await this.store.getWeekIdeas();
  },

  // ---- modale d'une idée ----
  openTemplateDetail(id) {
    this.templateSel = {};
    this.templateExtras = [];
    this.extraName = "";
    this.extraQty = "";
    this.extraUnit = "g";
    this.openTemplateId = id;
  },
  closeTemplateDetail() {
    this.openTemplateId = null;
    this.templateSel = {};
    this.templateExtras = [];
  },
  templateItemChecked(key) {
    return !!this.templateSel[key];
  },
  // Cocher = "tout l'article" par défaut, corrigeable ensuite.
  toggleTemplateItem(item) {
    if (this.templateSel[item.key]) delete this.templateSel[item.key];
    else this.templateSel[item.key] = { qty: String(item.qty ?? 0) };
  },
  // Part de la quantité saisie qui dépasse le stock : ira dans les courses.
  templateShortfall(item) {
    const sel = this.templateSel[item.key];
    if (!sel) return 0;
    const want = Number(sel.qty);
    if (!(want > 0)) return 0;
    const diff = round2(want - (item.qty || 0));
    return diff > 0 ? diff : 0;
  },
  async addTemplateExtra() {
    const qty = Number(this.extraQty);
    if (!this.extraName.trim()) { this.showToast("Indique le nom de l'ingrédient"); return; }
    if (!(qty > 0)) { this.showToast("Indique une quantité supérieure à 0"); return; }
    const name = await this.ensureKnownIngredient(this.extraName);
    if (!name) return;
    const unit = unitOptionsFor(name).includes(this.extraUnit) ? this.extraUnit : (defaultUnitFor(name) || this.extraUnit);
    if (isBasicLine(name, unit)) {
      this.showToast("Les basiques (sel, huile…) sont déjà considérés comme présents");
      return;
    }
    const c = toBase(name, unit, qty);
    const key = stockKey(name, unit);
    if (this.fridgeItems[key]) {
      this.showToast(`${name} est déjà au Frigo : coche-le dans la liste ci-dessus`);
      return;
    }
    const existing = this.templateExtras.find(e => e.key === key);
    if (existing) existing.qty = round2(existing.qty + c.qty);
    else this.templateExtras.push({ key, name, unit: c.unit, qty: round2(c.qty) });
    this.extraName = "";
    this.extraQty = "";
  },
  removeTemplateExtra(i) {
    this.templateExtras.splice(i, 1);
  },

  // ---- ajout à la semaine : aucune déduction du Frigo ici ----
  async addIdeaToWeek() {
    const tpl = this.openTemplate_;
    if (!tpl) return;
    const items = [];
    for (const [key, sel] of Object.entries(this.templateSel)) {
      const f = this.fridgeItems[key];
      if (!f) continue; // disparu du Frigo entre-temps
      const qty = Number(sel.qty);
      if (!(qty >= 0)) { this.showToast(`Quantité invalide pour ${f.name}`); return; }
      items.push({ key, name: f.name, unit: f.unit || "", qty });
    }
    for (const ex of this.templateExtras) {
      items.push({ key: ex.key, name: ex.name, unit: ex.unit, qty: ex.qty });
    }
    if (!items.length) { this.showToast("Sélectionne au moins un ingrédient"); return; }
    try {
      const before = this.aggregatedIngredients;
      const listBefore = this.shoppingList;
      await this.store.addWeekIdea(tpl.id, items);
      await this.refreshWeekIdeas();
      // Même règle que pour une recette : ce que le Frigo ne couvre pas réapparaît.
      await this.resurfaceNeeds(before, items.map(i => i.key));
      this.notifyAdded(listBefore);
      this.closeTemplateDetail();
      this.showToast(`${tpl.title} ajoutée à ta semaine 👍`);
    } catch (e) { this.showToast(this.friendlyError(e)); }
  },

  // ---- affichage dans Ma semaine ----
  ideaTitle(idea) {
    const tpl = templateById(idea.templateId);
    return tpl ? tpl.title : "Idée vide-frigo";
  },
  ideaEmoji(idea) {
    const tpl = templateById(idea.templateId);
    return tpl ? tpl.emoji : "💡";
  },
  ideaSummary(idea) {
    return (idea.items || []).map(i => i.name).join(", ");
  },

  async quickRemoveIdea(id) {
    try {
      await this.store.removeWeekIdea(id);
      await this.refreshWeekIdeas();
    } catch (e) { this.showToast(this.friendlyError(e)); }
  },

  // "Cuisinée" : c'est ici, et seulement ici, que le Frigo est déduit.
  // Quantité > 0 : on soustrait (suppression automatique à 0). Quantité
  // inconnue (0) : l'article entier est retiré. Tout article qui disparaît
  // du Frigo redevient éligible à la liste de courses.
  async markIdeaCooked(id) {
    const idea = this.weekIdeas.find(i => i.id === id);
    if (!idea) return;
    try {
      const touched = [];
      for (const it of idea.items || []) {
        // v0.7 : une idée ajoutée avant la conversion garde l'ancienne unité.
        const key = it.unit ? stockKey(it.name, it.unit) : it.key;
        if (!this.fridgeItems[key]) continue; // rien à déduire
        const qty = Number(it.qty) || 0;
        if (qty > 0) await this.takeFromFridge(key, it.unit ? toBase(it.name, it.unit, qty).qty : qty);
        else await this.removeFromFridge(key);
        await this.refreshFridge();
        touched.push(key);
      }
      await this.refreshFridge();
      for (const key of touched) {
        if (!this.fridgeItems[key]) await this.store.removeRemovedOverride(key);
      }
      await this.refreshOverrides();
      await this.store.removeWeekIdea(id);
      await this.refreshWeekIdeas();
      const counted = await this.recordCooked("idea", idea.templateId);
      this.showToast(counted ? `${this.ideaTitle(idea)} cuisinée 🍳` : `${this.ideaTitle(idea)} cuisinée 🍳 (non comptée dans les statistiques)`);
    } catch (e) { this.showToast(this.friendlyError(e)); }
  }
};
