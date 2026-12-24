import assert from 'node:assert/strict';
import { parseOptionalQty, chooseUnit, editUnitOptions, resolvePurchase,
  mergeShoppingLines, splitEditedTotal, returnEntry, needsToResurface,
  rebuyDefaults, linesFor } from '../js/courses-logic.js';
import { registerCustomIngredients } from '../js/ingredients-ref.js';

// Quantité facultative
assert.deepEqual(parseOptionalQty(''), { ok: true, qty: null });
assert.deepEqual(parseOptionalQty(null), { ok: true, qty: null });
assert.deepEqual(parseOptionalQty('2'), { ok: true, qty: 2 });
assert.deepEqual(parseOptionalQty(0.5), { ok: true, qty: 0.5 });
assert.equal(parseOptionalQty('-1').ok, false);
assert.equal(parseOptionalQty(0).ok, false);
assert.equal(parseOptionalQty('abc').ok, false);

// Unité : jamais remplacée en silence, l'appelant sait qu'elle a été refusée
assert.deepEqual(chooseUnit('Carotte', 'g'), { ok: true, unit: 'g' });
assert.deepEqual(chooseUnit('Carotte', 'l'), { ok: false, unit: 'pièce' });

// Fenêtres ✏️ : unités du référentiel + unité d'origine tant que le nom ne change pas
assert.deepEqual(editUnitOptions('Carotte', 'Carotte', 'pièce'), ['pièce', 'g', 'kg']); // v0.7 : kg proposé avec g
assert.deepEqual(editUnitOptions('Carotte', 'Carotte', 'cs'), ['pièce', 'g', 'kg', 'cs']);
assert.deepEqual(editUnitOptions('Riz', 'Carotte', 'cs'), ['g', 'kg']);
assert.deepEqual(editUnitOptions('Carotte', 'Carotte', null), ['pièce', 'g', 'kg']);

// Achat d'une ligne manuelle : clé nom|unité (plus jamais manual-xxx)
const manual = (name, unit, qty) => ({ key: 'manual-abc', name, unit, buyQty: qty, isManual: true });
assert.deepEqual(resolvePurchase(manual('Carotte', 'pièce', 2), 'Carotte'),
  { key: 'carotte|piece', name: 'Carotte', unit: 'pièce', qty: 2 });
// ancienne ligne sans unité ni quantité : unité de base, quantité 0
assert.deepEqual(resolvePurchase(manual('Spaghetti', '', null), 'Spaghetti'),
  { key: 'spaghetti|g', name: 'Spaghetti', unit: 'g', qty: 0 });
// inconnu fraîchement classé : première unité choisie
registerCustomIngredients([{ name: 'Papier toilette', rayon: 'Autres', units: ['pièce', 'sachet'] }]);
assert.equal(resolvePurchase(manual('Papier toilette', null, null), 'Papier toilette').key, 'papier toilette|piece');
// ligne calculée depuis les recettes : inchangée
assert.deepEqual(resolvePurchase({ key: 'riz|g', name: 'Riz', unit: 'g', buyQty: 150 }, 'Riz'),
  { key: 'riz|g', name: 'Riz', unit: 'g', qty: 150 });
// ---- étape 2 : une seule ligne par ingrédient + unité, les quantités s'additionnent ----
const derived = (name, unit, buyQty, extra = {}) => ({ key: `${name.toLowerCase()}|${unit === 'pièce' ? 'piece' : unit}`, name, unit, buyQty, totalQty: buyQty, isAuGout: unit === 'au-gout', sources: [{ recipeId: 'r1', recipeTitle: 'R1' }], ...extra });
const row = (id, name, unit, qty) => ({ id, name, unit, qty });
let lines = mergeShoppingLines([derived('Carotte', 'pièce', 3)], [row('m1', 'Carotte', 'pièce', 2)]);
assert.equal(lines.length, 1);
assert.equal(lines[0].buyQty, 5);
assert.equal(lines[0].key, 'carotte|piece');
assert.equal(lines[0].derivedKey, 'carotte|piece');
assert.equal(lines[0].derivedQty, 3);
assert.equal(lines[0].manualQty, 2);
assert.deepEqual(lines[0].manualIds, ['m1']);
assert.equal(lines[0].isManual, false);
assert.equal(lines[0].sources.length, 1);
// la recette écrit « Carottes » : même ligne, et la clé de la recette est gardée
lines = mergeShoppingLines([derived('Carottes', 'pièce', 3)], [row('m1', 'Carotte', 'pièce', 2)]);
assert.equal(lines.length, 1);
assert.equal(lines[0].buyQty, 5);
assert.equal(lines[0].derivedKey, 'carottes|piece');
// deux lignes de recettes différentes restent séparées ; l'ajout va à la correspondance exacte
lines = mergeShoppingLines([derived('Carottes', 'pièce', 3), derived('Carotte', 'pièce', 1)], [row('m1', 'Carotte', 'pièce', 2)]);
assert.deepEqual(lines.map(l => l.buyQty), [3, 3]);
// unités différentes : deux lignes
lines = mergeShoppingLines([derived('Carotte', 'g', 200)], [row('m1', 'Carotte', 'pièce', 2)]);
assert.equal(lines.length, 2);
// deux ajouts manuels (retours) du même ingrédient : une ligne
lines = mergeShoppingLines([], [row('m1', 'Carotte', 'pièce', 2), row('m2', 'carotte', 'pièce', 0.5)]);
assert.equal(lines.length, 1);
assert.equal(lines[0].buyQty, 2.5);
assert.equal(lines[0].isManual, true);
assert.equal(lines[0].derivedKey, null);
assert.deepEqual(lines[0].manualIds, ['m1', 'm2']);
// quantités facultatives
lines = mergeShoppingLines([], [row('m1', 'Riz', 'g', null), row('m2', 'Riz', 'g', null)]);
assert.equal(lines[0].buyQty, null);
lines = mergeShoppingLines([derived('Riz', 'g', 150)], [row('m1', 'Riz', 'g', null)]);
assert.equal(lines[0].buyQty, 150);
// ancienne ligne sans unité : rattachée à l'unité de base
lines = mergeShoppingLines([derived('Carotte', 'pièce', 3)], [row('m1', 'Carotte', '', null)]);
assert.equal(lines.length, 1);
// ligne purement manuelle : unité conservée telle qu'enregistrée (résolue à l'achat)
assert.equal(mergeShoppingLines([], [row('m1', 'Spaghetti', '', null)])[0].unit, '');

// ✏️ sur une ligne mélangée : la part ajoutée est gardée jusqu'au nouveau total
assert.deepEqual(splitEditedTotal(6, 2), { manualQty: 2, derivedQty: 4 });
assert.deepEqual(splitEditedTotal(1.5, 2), { manualQty: 1.5, derivedQty: 0 });
assert.deepEqual(splitEditedTotal(0, 2), { manualQty: 0, derivedQty: 0 });
assert.deepEqual(splitEditedTotal(0.3, 0.1), { manualQty: 0.1, derivedQty: 0.2 });

// ↩ : ce qui repart du Frigo vers les courses
assert.deepEqual(returnEntry({ key: 'carotte|piece', name: 'Carotte', unit: 'pièce', qty: 2 }, 'Carotte', 'manual-x'),
  { id: 'manual-x', name: 'Carotte', unit: 'pièce', qty: 2 });
assert.equal(returnEntry({ name: 'Riz', unit: 'g', qty: 0 }, 'Riz', 'm').qty, null);
assert.equal(returnEntry({ name: 'Riz', unit: '', qty: 3 }, 'Riz', 'm').unit, 'g');

// Recette ajoutée / portions augmentées : les besoins non couverts réapparaissent
const need = (key, totalQty, unit = 'pièce', isStaple = false) => ({ key, totalQty, unit, isAuGout: unit === 'au-gout', isStaple });
const res = needsToResurface(
  [need('a|piece', 3), need('b|piece', 2), need('d|piece', 1)],
  [need('a|piece', 6), need('b|piece', 2), need('c|piece', 1), need('d|piece', 2), need('sel|pincee', 2, 'pincée', true), need('x|au-gout', 0, 'au-gout'), need('y|au-gout', 0, 'au-gout')],
  ['a|piece', 'b|piece', 'c|piece', 'd|piece', 'sel|pincee', 'x|au-gout', 'y|au-gout'],
  { 'a|piece': { qty: 3 }, 'c|piece': { qty: 0 }, 'd|piece': { qty: 5 }, 'y|au-gout': { qty: 0 } });
// a : 6 > 3 ; b : rien au Frigo ; c : stock 0 ; d : couvert ; x : au goût absent ; y : au goût présent
assert.deepEqual(res.unhide, ['a|piece', 'b|piece', 'c|piece', 'x|au-gout']);
// quantité fixée à la main effacée seulement si le besoin a augmenté ET n'est pas couvert par le Frigo
assert.deepEqual(res.resetQty, ['a|piece', 'c|piece']);
// 🛒 Racheter : un conditionnement proposé quand il existe, sinon quantité vide dans l'unité du Frigo
assert.deepEqual(rebuyDefaults({ unit: 'ml', qty: 300 }, 'Lait'), { qty: 1000, unit: 'ml', packLabel: 'brique' });
assert.deepEqual(rebuyDefaults({ unit: 'pièce', qty: 2 }, 'Yaourt'), { qty: 125, unit: 'g', packLabel: 'pot' });
assert.deepEqual(rebuyDefaults({ unit: 'pièce', qty: 2 }, 'Carotte'), { qty: '', unit: 'pièce', packLabel: '' });
assert.deepEqual(rebuyDefaults({ unit: '', qty: 0 }, 'Carotte'), { qty: '', unit: 'pièce', packLabel: '' });

// Déjà dans les courses : mêmes ingrédients quelle que soit l'unité ou l'orthographe
const listed = [{ name: 'Carottes', unit: 'pièce' }, { name: 'Carotte', unit: 'g' }, { name: 'Riz', unit: 'g' }];
assert.deepEqual(linesFor(listed, 'Carotte'), listed.slice(0, 2));
assert.deepEqual(linesFor(listed, 'Lait'), []);
console.log('courses OK');
