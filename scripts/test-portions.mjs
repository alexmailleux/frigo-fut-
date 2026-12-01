// node scripts/test-portions.mjs — bouton des portions
import assert from 'node:assert/strict';
import { RECIPES } from '../js/recipes-data.js';
import { scaledQty } from '../js/utils.js';
import { nextServings, harmonizeServings, normalizeRecipe, aggregateRecipeLines, BASE_MIN, BASE_MAX, cleanDefaultServings, initialServings, HOUSEHOLD_SERVINGS_MAX } from '../js/recipe-lines.js';

const failures = [];
const t = (label, fn) => { try { fn(); } catch (e) { failures.push(label + ' : ' + e.message.split('\n').slice(0, 4).join(' ')); } };

t('« − » fonctionne à 8, 10 et 50', () => { assert.equal(nextServings(8, -1), 7); assert.equal(nextServings(10, -1), 9); assert.equal(nextServings(50, -1), 49); });
t('« + » n\'a pas de maximum', () => { assert.equal(nextServings(6, 1), 7); assert.equal(nextServings(8, 1), 9); assert.equal(nextServings(99, 1), 100); });
t('minimum 1', () => { assert.equal(nextServings(2, -1), 1); assert.equal(nextServings(1, -1), 1); });


// Portions de base entre 4 et 8
const all = RECIPES.map(normalizeRecipe);
const by = (list, id) => list.find((r) => r.id === id);
t('bornes', () => assert.deepEqual([BASE_MIN, BASE_MAX], [4, 8]));
t('les 125 recettes sont entre 4 et 8', () => assert.deepEqual(all.filter((r) => r.baseServings < 4 || r.baseServings > 8).map((r) => r.title), []));
t('la bibliothèque gelée n\'est pas modifiée', () => assert.equal(RECIPES.filter((r) => r.baseServings < 4 || r.baseServings > 8).length, 72));
const KEPT = ['lahmajin-petite-pizza-armenienne-a-la-viande', 'banh-bao-pate-de-viande-vietnamien', 'pate-a-galettes-de-ble-noir-traditionnelle'];
t('Lahmajin, Banh bao, galettes : 8 portions, quantités inchangées', () => {
  for (const id of KEPT) {
    assert.equal(by(all, id).baseServings, 8, id);
    assert.deepEqual(by(all, id).ingredients.map((i) => i.qty), by(RECIPES, id).ingredients.map((i) => i.qty), id);
  }
  assert.equal(by(all, KEPT[2]).ingredients.find((i) => /sarrasin/i.test(i.label)).qty, 330);
});
t('autres recettes : mêmes quantités par personne (à 0,01 près), « au goût » intact', () => {
  for (const raw of RECIPES.filter((r) => !KEPT.includes(r.id))) {
    const r = by(all, raw.id);
    assert.equal(r.baseServings, Math.min(8, Math.max(4, raw.baseServings)));
    raw.ingredients.forEach((ing, n) => {
      const got = r.ingredients[n].qty;
      if (ing.qty === null || ing.qty === undefined) assert.equal(got, ing.qty);
      else assert.ok(Math.abs(got - ing.qty * r.baseServings / raw.baseServings) <= 0.005 + 1e-9, raw.title + ' ' + ing.name);
    });
  }
});
t('recette pour 2 : quantités doublées à 4, identiques à 2 portions', () => {
  const raw = RECIPES.find((r) => r.baseServings === 2), r = by(all, raw.id);
  raw.ingredients.forEach((ing, n) => {
    if (!ing.qty || ing.unit === 'au-gout') return;
    assert.equal(r.ingredients[n].qty, ing.qty * 2);
    assert.equal(scaledQty(r.ingredients[n], 2, r.baseServings), ing.qty);
  });
});
t('3 -> 4 portions : retour exact à 3', () => {
  const r = normalizeRecipe({ id: 'x', baseServings: 3, ingredients: [{ name: 'Carotte', unit: 'pièce', qty: 1 }] });
  assert.equal(r.ingredients[0].qty, 1.33);
  assert.equal(Math.round(scaledQty(r.ingredients[0], 3, 4) * 100) / 100, 1);
});
t('normaliser deux fois ne change plus rien', () => assert.deepEqual(all.map(normalizeRecipe), all));
t('portions absentes : considérées comme 2', () => {
  const r = harmonizeServings({ ingredients: [{ name: 'Carotte', unit: 'pièce', qty: 3 }] });
  assert.deepEqual([r.baseServings, r.ingredients[0].qty], [4, 6]);
});
t('quantité vide ou « au goût » : jamais transformée en 0', () => {
  const r = harmonizeServings({ baseServings: 2, ingredients: [{ qty: null }, { qty: '' }, { qty: undefined }, { qty: 0 }] });
  assert.deepEqual(r.ingredients.map((i) => i.qty), [null, '', undefined, 0]);
});
t('liste de courses : une recette pour 2 ajoutée à 4 double les besoins', () => {
  const raw = RECIPES.find((r) => r.baseServings === 2), r = by(all, raw.id);
  const total = (rec, servings) => aggregateRecipeLines([{ recipe: rec, servings }]).reduce((a, n) => a + n.totalQty, 0);
  const atTwo = total(r, 2);
  assert.ok(atTwo > 0 && Math.abs(total(r, 4) - 2 * atTwo) < 1e-9);
});

// Portions par défaut du foyer (v0.5.5)
t('réglage du foyer : entier de 1 à 12, sinon « Selon la recette » (null)', () => {
  assert.equal(HOUSEHOLD_SERVINGS_MAX, 12);
  assert.equal(cleanDefaultServings(3), 3); assert.equal(cleanDefaultServings('6'), 6);
  assert.equal(cleanDefaultServings(1), 1); assert.equal(cleanDefaultServings(12), 12);
  for (const v of [null, undefined, '', 0, 13, -2, 2.5, 'abc', NaN]) assert.equal(cleanDefaultServings(v), null, String(v));
});
t('portions proposées à l\'ouverture d\'une recette', () => {
  const recipe = { baseServings: 6 };
  assert.equal(initialServings({ recipe }), 6, 'sans réglage : portions de base');
  assert.equal(initialServings({ recipe, householdDefault: 2 }), 2, 'réglage du foyer');
  assert.equal(initialServings({ recipe, householdDefault: 2, existing: { servings: 9 } }), 9, 'déjà dans la semaine : inchangé');
  assert.equal(initialServings({ recipe, householdDefault: 'x' }), 6, 'réglage invalide ignoré');
  assert.equal(initialServings({}), 2, 'recette inconnue');
});

if (failures.length) { console.error('ÉCHECS (' + failures.length + ') :\n' + failures.join('\n')); process.exit(1); }
console.log('OK — portions');
