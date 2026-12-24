/**
 * courses-logic.js — v0.5.3
 * Logique pure de la liste de courses et du Frigo (testable avec Node).
 * Toutes les unités et les noms passent par le référentiel (ingredients-ref.js).
 */
import { normalizeKey } from './utils.js';
import { unitOptionsFor, defaultUnitFor, normText, canonicalName } from './ingredients-ref.js';
import { toBase } from './units-logic.js';
import { PACKAGING } from './packaging-data.js';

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
  // v0.7 : on achète le conditionnement entier.
  const qty = item.pack ? item.pack.total : item.buyQty ?? 0;
  if (!item.isManual) {
    return { key: item.key, name: item.name, unit: item.unit || null, qty };
  }
  const unit = item.unit || baseUnit(name);
  return { key: normalizeKey(name, unit), name, unit, qty };
}

const round2 = (n) => Math.round(n * 100) / 100;
// null = « quantité non précisée » : elle n'enlève rien à l'autre part.
const addQty = (a, b) => (a === null ? b : b === null ? a : round2(a + b));
// Identité d'une ligne de courses : ingrédient du référentiel + unité (« Carottes » = « Carotte »).
const identity = (name, unit) => normalizeKey(canonicalName(name), unit);

/**
 * Une seule ligne par ingrédient + unité : les ajouts à la main (saisie ou retour du Frigo)
 * s'additionnent à la ligne calculée depuis les recettes. L'addition est faite à l'affichage :
 * retirer une recette ne supprime donc jamais ce qui a été ajouté à la main.
 * La ligne calculée garde sa clé (c'est elle que le Frigo soustrait) ; deux lignes calculées
 * ne sont jamais fusionnées entre elles.
 */
export function mergeShoppingLines(derivedLines, manualRows) {
  const lines = derivedLines.map((d) => ({
    ...d, derivedKey: d.key, derivedQty: d.buyQty, manualIds: [], manualQty: null, isManual: false
  }));
  for (const row of manualRows) {
    const given = row.qty === null || row.qty === undefined || row.qty === '' ? null : Number(row.qty);
    const converted = row.unit ? toBase(row.name, row.unit, given) : null;
    const m = converted ? { ...row, unit: converted.unit, qty: converted.qty } : row;
    const unit = m.unit || baseUnit(m.name);
    const exact = normalizeKey(m.name, unit);
    const id = identity(m.name, unit);
    let line = lines.find((l) => l.derivedKey === exact)
      || lines.find((l) => identity(l.name, l.unit || baseUnit(l.name)) === id);
    if (!line) {
      line = {
        key: id, derivedKey: null, derivedQty: null, name: m.name, unit: m.unit || '', buyQty: null,
        manualIds: [], manualQty: null, isManual: true, isAuGout: !m.unit, sources: []
      };
      lines.push(line);
    }
    const qty = m.qty === null || m.qty === undefined || m.qty === '' ? null : Number(m.qty);
    line.manualIds.push(m.id);
    line.manualQty = addQty(line.manualQty, qty);
    line.buyQty = addQty(line.buyQty, qty);
    if (line.isManual && m.unit) { line.unit = m.unit; line.isAuGout = false; }
  }
  // v0.7 : les conversions produisent des décimales longues.
  return lines.map((l) => (l.isManual && l.buyQty !== null ? { ...l, buyQty: round2(l.buyQty) } : l));
}

/** ✏️ sur une ligne mélangée : la part ajoutée à la main est conservée jusqu'au nouveau total. */
export function splitEditedTotal(total, manualQty) {
  const manual = Math.min(manualQty || 0, total);
  return { manualQty: manual, derivedQty: round2(total - manual) };
}

/** ↩ : la ligne à ajouter aux courses pour un article du Frigo (quantité 0 = non précisée). */
export function returnEntry(fridgeItem, name, id) {
  return { id, name, unit: fridgeItem.unit || baseUnit(name), qty: fridgeItem.qty > 0 ? fridgeItem.qty : null };
}

/** 🛒 Racheter : quantité proposée (un conditionnement s'il existe, sinon vide). */
export function rebuyDefaults(fridgeItem, name) {
  const entry = PACKAGING[canonicalName(name)];
  if (entry?.pack) return { qty: entry.pack.qty, unit: entry.base, packLabel: entry.pack.label };
  return { qty: '', unit: fridgeItem.unit || baseUnit(name), packLabel: '' };
}

/** Lignes de courses du même ingrédient, quelle que soit l'unité. */
export function linesFor(lines, name) {
  const wanted = canonicalName(name);
  return lines.filter((l) => canonicalName(l.name) === wanted);
}

/**
 * Après l'ajout d'une recette ou une hausse des portions. `before` / `after` : besoins agrégés.
 * unhide : ingrédients concernés que le stock ne couvre pas (ils doivent réapparaître) ;
 * resetQty : parmi eux, ceux dont le besoin a augmenté (une quantité fixée à la main est périmée).
 */
export function needsToResurface(before, after, keys, fridge) {
  const wanted = new Set(keys);
  const previous = new Map(before.filter((n) => !n.isStaple).map((n) => [n.key, n.totalQty]));
  const unhide = [];
  const resetQty = [];
  for (const n of after) {
    if (!wanted.has(n.key) || n.isStaple) continue;
    const stock = fridge[n.key];
    const missing = n.isAuGout ? !stock : round2(n.totalQty - (stock ? stock.qty : 0)) > 0;
    if (!missing) continue;
    unhide.push(n.key);
    if (!n.isAuGout && n.totalQty > (previous.get(n.key) || 0)) resetQty.push(n.key);
  }
  return { unhide, resetQty };
}
