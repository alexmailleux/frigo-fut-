/**
 * recipe-lines.js — v0.5.3 (étape C)
 * Les lignes de recettes passent ici avant d'alimenter les courses, le Frigo et « Cuisiné » :
 * un seul nom par ingrédient, et une seule liste de basiques (celle du référentiel).
 * Les fichiers gelés ne sont pas modifiés : le libellé d'origine est gardé dans `label`.
 * Logique pure, testable avec Node (scripts/test-etape-c.mjs).
 */
import { normalizeKey, scaledQty } from './utils.js';
import { canonicalName, recipeIngredientCanons, isKnownRecipeName, resolveIngredient, isStaple, normText } from './ingredients-ref.js';
import { toBase, stockKey } from './units-logic.js';

/** Nom utilisé hors de la fiche recette. Une ligne composée (« Sel et poivre ») reste telle quelle. */
export function lineName(label) {
  const text = String(label ?? '').trim();
  if (!isKnownRecipeName(text)) return canonicalName(text);
  const canons = recipeIngredientCanons(text);
  return canons.length === 1 ? canons[0] : text;
}

/** Bouton des portions : minimum 1, aucun maximum. */
export function nextServings(current, delta) {
  return Math.max(1, Number(current) + delta);
}

/* Portions par défaut du foyer (v0.5.5) : null = « Selon la recette ». */
export const HOUSEHOLD_SERVINGS_MAX = 12;

/** Réglage valide : entier de 1 à 12 ; toute autre valeur donne null (« Selon la recette »). */
export function cleanDefaultServings(value) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= HOUSEHOLD_SERVINGS_MAX ? n : null;
}

/**
 * Portions proposées à l'ouverture d'une recette : celles de la semaine si elle y est déjà,
 * sinon le réglage du foyer, sinon les portions de base de la recette.
 */
export function initialServings({ existing, recipe, householdDefault } = {}) {
  if (existing) return existing.servings;
  return cleanDefaultServings(householdDefault) ?? (recipe?.baseServings || 2);
}

export const BASE_MIN = 4;
export const BASE_MAX = 8;

// Décisions d'Alex (29/11/2026) : pour ces recettes, seul le nombre affiché change.
const KEEP_QUANTITIES = new Set([
  'lahmajin-petite-pizza-armenienne-a-la-viande',
  'banh-bao-pate-de-viande-vietnamien',
  'pate-a-galettes-de-ble-noir-traditionnelle'
]);

/**
 * Portions de base ramenées entre BASE_MIN et BASE_MAX, quantités recalculées en proportion
 * (sauf exceptions). Rien n'est écrit : la conversion se fait à la lecture.
 */
export function harmonizeServings(recipe) {
  const base = Number(recipe.baseServings) || 2;
  const target = Math.min(BASE_MAX, Math.max(BASE_MIN, base));
  if (target === base) return { ...recipe, baseServings: base };
  const factor = KEEP_QUANTITIES.has(recipe.id) ? 1 : target / base;
  const scale = (qty) => (factor !== 1 && Number(qty) > 0 ? Math.round(qty * factor * 100) / 100 : qty);
  return {
    ...recipe,
    baseServings: target,
    ingredients: (recipe.ingredients || []).map((i) => ({ ...i, qty: scale(i.qty) }))
  };
}

/** Copie de la recette : portions harmonisées, `name` unifié, `label` = texte d'origine. */
export function normalizeRecipe(raw) {
  const recipe = harmonizeServings(raw);
  return {
    ...recipe,
    ingredients: (recipe.ingredients || []).map((i) => {
      const label = i.label || i.name;
      return { ...i, label, name: lineName(label) };
    })
  };
}

// Une seule fiche par herbe : c'est la ligne (formulation, unité) qui dit si on l'a au placard.
const HERBS = new Set(['Coriandre', 'Persil', 'Origan', 'Romarin', 'Thym']);

function herbIsBasic(label, unit) {
  const text = normText(label);
  if (/\b(seche|sechee|seches|sechees|moulu|moulue|moulus|moulues|en poudre|epices)\b/.test(text)) return true;
  if (/\b(frais|fraiche|fraiches|feuille|feuilles)\b/.test(text)) return false;
  return unit === 'cc' || unit === 'pincée';
}

function componentsOf(label) {
  if (isKnownRecipeName(label)) return recipeIngredientCanons(label);
  // saisie libre : on n'accepte que le sûr, dans le doute l'ingrédient reste à acheter
  const r = resolveIngredient(label);
  if (r.status === 'exact' || r.status === 'corrected') return [r.ingredient];
  return /^eau /.test(normText(label)) ? ['Eau'] : [];
}

/**
 * LA liste des basiques. `label` : texte d'origine de la ligne, `unit` : son unité.
 * Une ligne composée n'est basique que si tous ses ingrédients le sont.
 */
export function isBasicLine(label, unit) {
  const parts = componentsOf(String(label ?? '').trim());
  return parts.length > 0 && parts.every((n) => (HERBS.has(n) ? herbIsBasic(label, unit) : isStaple(n)));
}

/**
 * Besoins de la semaine à partir de recettes normalisées. Une même clé peut sortir deux fois
 * (basique et à acheter : coriandre en poudre et coriandre fraîche) sans mélanger les quantités.
 */
export function aggregateRecipeLines(selections) {
  const map = new Map();
  for (const { recipe, servings } of selections) {
    for (const ing of recipe.ingredients) {
      const basic = isBasicLine(ing.label || ing.name, ing.unit);
      // v0.7 : ce qui s'achète est compté dans une seule unité par ingrédient.
      const convert = !basic && ing.unit !== 'au-gout';
      const unit = convert ? toBase(ing.name, ing.unit, 0).unit : ing.unit;
      const key = convert ? stockKey(ing.name, ing.unit) : normalizeKey(ing.name, ing.unit);
      const bucket = key + (basic ? '#basique' : '');
      if (!map.has(bucket)) {
        map.set(bucket, { key, name: ing.name, unit, totalQty: 0, isAuGout: ing.unit === 'au-gout', isStaple: basic, sources: [] });
      }
      const need = map.get(bucket);
      const qty = scaledQty(ing, servings, recipe.baseServings);
      if (qty !== null) need.totalQty += convert ? toBase(ing.name, ing.unit, qty).qty : qty;
      if (!need.sources.some((s) => s.recipeId === recipe.id)) need.sources.push({ recipeId: recipe.id, recipeTitle: recipe.title });
    }
  }
  return [...map.values()];
}

const words = (s) => ' ' + normText(s).split(' ').map((w) => (w.length > 3 ? w.replace(/[sx]$/, '') : w)).join(' ') + ' ';

/** Deux noms se recoupent-ils par mots entiers ? (« Ail » ne doit pas trouver « volaille ») */
export function namesOverlap(a, b) {
  const x = words(a), y = words(b);
  return x.includes(y) || y.includes(x);
}
