import assert from 'node:assert/strict';
import { parseOptionalQty, chooseUnit, editUnitOptions, resolvePurchase } from '../js/courses-logic.js';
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
assert.deepEqual(editUnitOptions('Carotte', 'Carotte', 'pièce'), ['pièce', 'g']);
assert.deepEqual(editUnitOptions('Carotte', 'Carotte', 'cs'), ['pièce', 'g', 'cs']);
assert.deepEqual(editUnitOptions('Riz', 'Carotte', 'cs'), ['g']);
assert.deepEqual(editUnitOptions('Carotte', 'Carotte', null), ['pièce', 'g']);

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
console.log('courses OK');
