/**
 * courses-logic.js — v0.5.3
 * Logique pure de la liste de courses et du Frigo (testable avec Node).
 * Toutes les unités et les noms passent par le référentiel (ingredients-ref.js).
 */
import { normalizeKey } from './utils.js';
import { unitOptionsFor, defaultUnitFor, normText } from './ingredients-ref.js';

/** Quantité facultative : vide -> null ; sinon un nombre strictement positif. */
export function parseOptionalQty(raw) {
  if (raw === '' || raw === null || raw === undefined) return { ok: true, qty: null };
  const qty = Number(raw);
  return qty > 0 && Number.isFinite(qty) ? { ok: true, qty } : { ok: false, qty: null };
}

/** Unité de base d'un ingrédient (la première du référentiel ou du classement). */
export function baseUnit(name) {
  return defaultUnitFor(name) || unitOptionsFor(name)[0];
}

/** ok=false : l'unité demandée est refusée ; `unit` contient alors l'unité à proposer. */
export function chooseUnit(name, wanted) {
  return unitOptionsFor(name).includes(wanted)
    ? { ok: true, unit: wanted }
    : { ok: false, unit: baseUnit(name) };
}

/**
 * Unités proposées dans une fenêtre ✏️. L'unité déjà enregistrée reste disponible tant que le nom
 * ne change pas (des lignes de recettes utilisent des unités hors référentiel : la forcer casserait
 * la correspondance avec la recette).
 */
export function editUnitOptions(name, originalName, originalUnit) {
  const keep = originalUnit && normText(name) === normText(originalName) ? originalUnit : '';
  return unitOptionsFor(name, keep);
}

/** Ce qui entre au Frigo quand on coche une ligne. `name` : nom validé par le référentiel. */
export function resolvePurchase(item, name) {
  if (!item.isManual) {
    return { key: item.key, name: item.name, unit: item.unit || null, qty: item.buyQty ?? 0 };
  }
  const unit = item.unit || baseUnit(name);
  return { key: normalizeKey(name, unit), name, unit, qty: item.buyQty ?? 0 };
}
