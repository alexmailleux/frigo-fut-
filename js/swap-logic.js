/**
 * swap-logic.js — remplacement temporaire d'un ingrédient d'une recette de la semaine.
 * La recette de la bibliothèque n'est jamais modifiée : les choix sont rangés avec la recette de
 * la semaine (colonne `swaps`) et appliqués à la lecture. Ils disparaissent avec elle.
 *
 * Un choix : { i, from, name, qty, unit, servings }
 *   i, from  : position et libellé d'origine de la ligne remplacée
 *   name     : remplaçant, ou null pour « sans cet ingrédient »
 *   qty      : quantité saisie pour `servings` portions (null si « au goût »)
 * Logique pure, testable avec Node (scripts/test-swaps.mjs).
 */
import { lineName } from './recipe-lines.js';
import { unitOptionsFor, defaultUnitFor } from './ingredients-ref.js';

const round2 = (n) => Math.round(n * 100) / 100;
const labelOf = (ing) => ing.label || ing.name;

/** Position de la ligne visée : celle enregistrée, sinon le même libellé (recette modifiée). */
function indexFor(recipe, swap, taken) {
  const ings = recipe.ingredients || [];
  const fits = (k) => ings[k] && labelOf(ings[k]) === swap.from && !taken.has(k);
  if (fits(swap.i)) return swap.i;
  return ings.findIndex((_, k) => fits(k));
}

function replacement(recipe, original, swap) {
  if (!swap.name) return null;
  const base = Number(recipe.baseServings) || 2;
  const qty = swap.unit === 'au-gout' ? 0 : (swap.qty * base) / (Number(swap.servings) || base);
  return { ...original, label: swap.name, name: lineName(swap.name), unit: swap.unit, qty };
}

/**
 * Une entrée par ligne de la recette : { i, original, ing, swap }.
 * `ing` = la ligne à utiliser (null si retirée) ; `swap` = le choix appliqué, ou null.
 */
export function swapLines(recipe, swaps) {
  const chosen = new Map();
  for (const swap of swaps || []) {
    const k = indexFor(recipe, swap, chosen);
    if (k >= 0) chosen.set(k, swap);
  }
  return (recipe.ingredients || []).map((original, i) => {
    const swap = chosen.get(i) || null;
    return { i, original, swap, ing: swap ? replacement(recipe, original, swap) : original };
  });
}

/** La recette telle qu'elle sera cuisinée (l'objet d'origine s'il n'y a rien à changer). */
export function applySwaps(recipe, swaps) {
  if (!recipe || !swaps?.length) return recipe;
  return { ...recipe, ingredients: swapLines(recipe, swaps).map((l) => l.ing).filter(Boolean) };
}

export function countSwaps(recipe, swaps) {
  return recipe && swaps?.length ? swapLines(recipe, swaps).filter((l) => l.swap).length : 0;
}

export function clearSwap(swaps, i, from) {
  return (swaps || []).filter((s) => !(s.i === i && s.from === from));
}

export function setSwap(swaps, swap) {
  return [...clearSwap(swaps, swap.i, swap.from), swap];
}

/**
 * Proposition pour la fenêtre « Remplacer ». `line` : la ligne d'origine aux portions affichées.
 * La quantité est reprise si le remplaçant accepte la même unité, sinon elle reste à saisir.
 */
export function swapDefaults(line, name) {
  const wanted = (name || '').trim() || line.label;
  const atTaste = line.unit === 'au-gout';
  let units = unitOptionsFor(wanted, (name || '').trim() ? '' : line.unit);
  if (atTaste) return { qty: '', unit: 'au-gout', units: ['au-gout', ...units.filter((u) => u !== 'au-gout')] };
  if (units.includes(line.unit)) return { qty: line.qty > 0 ? round2(line.qty) : '', unit: line.unit, units };
  return { qty: '', unit: defaultUnitFor(wanted) || units[0], units };
}
