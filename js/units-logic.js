/**
 * units-logic.js — v0.7
 * Conversions d'unités, achat au conditionnement et vue fusionnée du Frigo.
 * Logique pure, testable avec Node (scripts/test-units.mjs). La base n'est pas modifiée :
 * les lignes du Frigo gardent leur unité et sont converties à la lecture.
 */
import { normalizeKey } from './utils.js';
import { canonicalName } from './ingredients-ref.js';
import { PACKAGING } from './packaging-data.js';

const METRIC = { kg: ['g', 1000], l: ['ml', 1000] };
const DISCRETE = new Set(['pièce', 'gousse']);
const round2 = (n) => Math.round(n * 100) / 100;

/** { unit, factor } : 1 `unit` d'origine = `factor` unités converties. */
function conversion(name, unit) {
  const [metricUnit, metricFactor] = METRIC[unit] || [unit, 1];
  const entry = PACKAGING[canonicalName(name)];
  if (!entry) return { unit: metricUnit, factor: metricFactor, known: metricUnit !== unit };
  if (metricUnit === entry.base) return { unit: entry.base, factor: metricFactor, known: true };
  const factor = entry.to[metricUnit];
  return factor
    ? { unit: entry.base, factor: factor * metricFactor, known: true }
    : { unit: metricUnit, factor: metricFactor, known: metricUnit !== unit };
}

/** Quantité exprimée dans l'unité de calcul de l'ingrédient (inchangée si aucune équivalence). */
export function toBase(name, unit, qty) {
  const c = conversion(name, unit);
  return { unit: c.unit, qty: qty === null || qty === undefined ? qty : qty * c.factor };
}

/** Clé de stock et de courses d'un ingrédient écrit dans une unité donnée. */
export function stockKey(name, unit) {
  const c = conversion(name, unit);
  return normalizeKey(c.known ? canonicalName(name) : name, c.unit);
}

/** Ce qu'il faut acheter pour couvrir `qty` ; null si l'ingrédient s'achète au poids ou à la pièce. */
export function packFor(name, unit, qty) {
  const pack = PACKAGING[canonicalName(name)]?.pack;
  const need = toBase(name, unit, qty);
  if (!pack || !(need.qty > 0) || need.unit !== PACKAGING[canonicalName(name)].base) return null;
  const count = Math.ceil(need.qty / pack.qty - 1e-6);
  return { count, label: pack.label, size: pack.qty, unit: need.unit, total: count * pack.qty };
}

/**
 * Vue du Frigo : une ligne par ingrédient et unité de calcul.
 * `raw` = { [clé en base]: { key, name, unit, qty } } ; `rawKeys` garde les lignes d'origine.
 */
export function mergeFridge(raw) {
  const out = {};
  for (const [rawKey, row] of Object.entries(raw || {})) {
    const c = row.unit ? conversion(row.name, row.unit) : { known: false };
    const key = c.known ? normalizeKey(canonicalName(row.name), c.unit) : rawKey;
    const item = c.known
      ? { key, name: canonicalName(row.name), unit: c.unit, qty: row.qty * c.factor }
      : { key, name: row.name, unit: row.unit, qty: row.qty };
    if (out[key]) {
      out[key].qty += item.qty;
      out[key].rawKeys.push(rawKey);
    } else out[key] = { ...item, rawKeys: [rawKey] };
    // v0.10 : la date du dernier achat ou de la dernière confirmation ; « congelé » seulement si tout l'est.
    if (row.seenAt !== undefined) {
      const view = out[key];
      if (!view.seenAt || row.seenAt > view.seenAt) view.seenAt = row.seenAt;
      view.frozen = view.frozen === false ? false : !!row.frozen;
    }
  }
  for (const item of Object.values(out)) item.qty = round2(item.qty);
  return out;
}

/**
 * Comment retirer `qty` (unité de la vue) des lignes d'origine d'un article :
 * [{ key, qty }] (quantité dans l'unité de la ligne) ou [{ key, remove: true }].
 */
export function subtractionPlan(entry, raw, qty) {
  let remaining = qty;
  const ops = [];
  for (const rawKey of entry.rawKeys) {
    if (!(remaining > 0)) break;
    const row = raw[rawKey];
    const factor = row.unit ? conversion(row.name, row.unit).factor : 1;
    const stock = row.qty * factor;
    const take = Math.min(remaining, stock);
    // Après conversion, un reliquat minuscule n'a pas de sens : la ligne est retirée.
    const dust = factor === 1 ? 0.005 : DISCRETE.has(entry.unit) ? 0.02 : 0.5;
    if (stock - take < dust) ops.push({ key: rawKey, remove: true });
    else ops.push({ key: rawKey, qty: round2(take / factor) });
    remaining -= take;
  }
  return ops;
}
