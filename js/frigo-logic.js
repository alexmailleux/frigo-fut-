/**
 * frigo-logic.js — v0.10 (le Frigo se tient tout seul)
 * Logique pure, testable avec Node (scripts/test-frigo-auto.mjs) :
 *  - « à vérifier » : âge d'un produit depuis son dernier achat ou sa dernière confirmation ;
 *  - « Toujours là ? » : ce que l'app retire de la liste parce que ce serait déjà au Frigo ;
 *  - « Cuisiné ? » : plats restés 7 jours dans la semaine, et ce qu'ils retirent du Frigo.
 * Les délais sont ceux choisis par Alex le 25/12/2026. Ce ne sont pas des dates de péremption.
 */
import { scaledQty } from './utils.js';
import { canonicalName, ingredientType, rayonOf, normText } from './ingredients-ref.js';
import { isBasicLine } from './recipe-lines.js';
import { toBase, stockKey, subtractionPlan } from './units-logic.js';
import { daysSince } from './cooked-logic.js';

export const AUTO_COOK_DAYS = 7;
/** Un produit acheté ou confirmé depuis moins de N jours n'est pas redemandé. */
export const CONFIRM_DAYS = 3;

export const KEEP_DAYS = { fish: 3, meat: 5, bread: 4, vegetable: 7, fruit: 10, dairy: 10, long: 30, other: 120 };

const names = (list) => new Set(list.map(normText));

// Produits qui se gardent longtemps, quel que soit leur type.
const LONG_KEEPING = names([
  'Pomme de terre', 'Pommes de terre grenailles', 'Oignon', 'Oignon blanc', 'Oignon rouge', 'Ail', 'Échalote',
  'Carotte', 'Carotte jaune', 'Gingembre', 'Courge spaghetti', 'Butternut', 'Potimarron', 'Potiron',
  'Beurre', 'Beurre allégé', 'Œuf',
  'Parmesan', 'Grana Padano', 'Pecorino romano', 'Comté', 'Emmental', 'Gruyère', 'Cheddar'
]);
const FRESH_BREAD = names(['Baguette', 'Ciabatta', 'Pain de campagne', 'Pain de mie', 'Pain naan', 'Pain pita', 'Pain à burger']);
const FRESH_DOUGH = names(['Pâte brisée', 'Pâte feuilletée', 'Pâte à pizza']);
const PLANT_MILK = names(["Lait d'avoine"]);
const FISH_WORDS = /poisson|saumon|thon|cabillaud|colin|merlu|truite|maquereau|sardine|crevette|scampi|moule|calamar|fruits de mer/;

const BY_TYPE = {
  poisson: 'fish', viande: 'meat', charcuterie: 'meat', fruit: 'fruit',
  legume: 'vegetable', salade: 'vegetable', aromate: 'vegetable', tubercule: 'vegetable',
  lait_creme: 'dairy', fromage: 'dairy', proteine_vege: 'dairy', oeuf: 'long'
};

/** Nombre de jours après lequel un produit est signalé « à vérifier ». */
export function shelfDays(name, frozen = false) {
  if (frozen) return KEEP_DAYS.other;
  const canon = canonicalName(name);
  const n = normText(canon);
  if (PLANT_MILK.has(n)) return KEEP_DAYS.other;
  if (LONG_KEEPING.has(n)) return KEEP_DAYS.long;
  if (FRESH_BREAD.has(n)) return KEEP_DAYS.bread;
  if (FRESH_DOUGH.has(n)) return KEEP_DAYS.dairy;
  const rayon = rayonOf(name);
  // Une herbe séchée passe au rayon épicerie (rayonOf).
  if (rayon === 'Épicerie & féculents') return KEEP_DAYS.other;
  const type = ingredientType(canon);
  // Ingrédient ajouté par le foyer (type « custom ») : seul son rayon est connu.
  if (type && type !== 'custom') return KEEP_DAYS[BY_TYPE[type] || 'other'];
  if (rayon === 'Viandes & poissons') return FISH_WORDS.test(n) ? KEEP_DAYS.fish : KEEP_DAYS.meat;
  if (rayon === 'Fruits & légumes') return KEEP_DAYS.vegetable;
  if (rayon === 'Produits laitiers & œufs') return KEEP_DAYS.dairy;
  return KEEP_DAYS.other;
}

/** { age (jours, ou null), frozen, stale } d'un article du Frigo (vue fusionnée). */
export function freshness(item, now = new Date()) {
  const age = item?.seenAt ? daysSince(item.seenAt, now) : null;
  const frozen = !!item?.frozen;
  return { age, frozen, stale: age !== null && age >= shelfDays(item.name, frozen) };
}

/**
 * « Toujours là ? » : les besoins de la semaine que le stock couvre, en tout ou en partie.
 * `needs` = besoins agrégés, `fridge` = vue fusionnée, `qtyOverrides` = quantités de courses
 * fixées à la main (la liste ne tient alors pas compte du Frigo).
 * Les produits « à vérifier » passent en tête.
 */
export function checkBeforeShopping(needs, fridge, qtyOverrides = {}, now = new Date()) {
  const out = [];
  const seen = new Set();
  for (const n of needs || []) {
    if (n.isStaple || n.isAuGout || qtyOverrides[n.key] || seen.has(n.key)) continue;
    const item = fridge[n.key];
    if (!item || !(item.qty > 0)) continue;
    const f = freshness(item, now);
    if (f.age !== null && f.age < CONFIRM_DAYS) continue;
    seen.add(n.key);
    out.push({ key: n.key, name: item.name, unit: item.unit, qty: item.qty, ...f });
  }
  return out.sort((a, b) => b.stale - a.stale || (b.age || 0) - (a.age || 0) || a.name.localeCompare(b.name, 'fr'));
}

/* ------------------------------------------------------------------ « Cuisiné ? » */

/** Jours restants avant la déduction automatique (0 ou moins = échu) ; null sans date d'ajout. */
export function daysBeforeAutoCook(addedAt, now = new Date()) {
  const age = addedAt ? daysSince(addedAt, now) : null;
  return age === null ? null : AUTO_COOK_DAYS - age;
}

export const isDue = (addedAt, now = new Date()) => {
  const left = daysBeforeAutoCook(addedAt, now);
  return left !== null && left <= 0;
};

/** Tout plat ajouté avant cette date (ISO) est échu : minuit (heure locale) il y a 6 jours. */
export function autoCookCutoff(now = new Date()) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - (AUTO_COOK_DAYS - 1)).toISOString();
}

/** Ce qu'une recette consomme : Map clé du Frigo -> quantité (les basiques sont ignorés). */
export function recipeUsage(recipe, servings) {
  const used = new Map(); // un même ingrédient peut figurer sur deux lignes
  for (const ing of recipe.ingredients) {
    if (isBasicLine(ing.label, ing.unit)) continue;
    const qty = scaledQty(ing, servings, recipe.baseServings);
    if (!qty) continue;
    const key = stockKey(ing.name, ing.unit);
    used.set(key, (used.get(key) || 0) + toBase(ing.name, ing.unit, qty).qty);
  }
  return used;
}

/** Idem pour une idée vide-frigo. Quantité inconnue (0) : null, tout l'article est consommé. */
export function ideaUsage(items) {
  const used = new Map();
  for (const it of items || []) {
    const key = it.unit ? stockKey(it.name, it.unit) : it.key;
    const qty = Number(it.qty) || 0;
    const part = qty > 0 ? (it.unit ? toBase(it.name, it.unit, qty).qty : qty) : null;
    const before = used.has(key) ? used.get(key) : 0;
    used.set(key, before === null || part === null ? null : before + part);
  }
  return used;
}

/**
 * Les lignes d'origine du Frigo qu'une consommation va toucher, avec de quoi les remettre :
 * [{ key, name, unit, qty (retiré, dans l'unité de la ligne), remove, seenAt, frozen }].
 */
export function deductionPlan(usage, fridge, raw) {
  const plan = [];
  for (const [key, qty] of usage) {
    const entry = fridge[key];
    if (!entry) continue;
    const ops = qty === null
      ? entry.rawKeys.map((k) => ({ key: k, remove: true }))
      : subtractionPlan(entry, raw, qty);
    for (const op of ops) {
      const row = raw[op.key];
      plan.push({
        key: op.key, name: row.name, unit: row.unit, qty: op.remove ? row.qty : op.qty,
        remove: !!op.remove, seenAt: row.seenAt || null, frozen: !!row.frozen
      });
    }
  }
  return plan;
}
