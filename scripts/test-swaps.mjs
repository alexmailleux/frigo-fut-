// node scripts/test-swaps.mjs — remplacement temporaire d'un ingrédient
import assert from 'node:assert/strict';
import { normalizeRecipe, aggregateRecipeLines, initialServings } from '../js/recipe-lines.js';
import { swapLines, applySwaps, setSwap, clearSwap, swapDefaults, countSwaps } from '../js/swap-logic.js';

const recipe = normalizeRecipe({
  id: 'r1', title: 'Test', baseServings: 4,
  ingredients: [
    { name: 'Crème fraîche', qty: 200, unit: 'ml' },
    { name: 'Carottes', qty: 4, unit: 'pièce' },
    { name: 'Sel', qty: 0, unit: 'au-gout' },
  ],
});
const needs = (swaps, servings = 4) => Object.fromEntries(
  aggregateRecipeLines([{ recipe: applySwaps(recipe, swaps), servings }]).map(n => [n.name, n]));

let n = 0;
const t = (label, fn) => { try { fn(); n++; } catch (e) { console.error('ÉCHEC', label, e.message); process.exitCode = 1; } };

// Saisi pour 2 portions : 100 ml de lait de coco à la place de la crème.
const coco = { i: 0, from: 'Crème fraîche', name: 'Lait de coco', qty: 100, unit: 'ml', servings: 2 };
const sans = { i: 1, from: 'Carottes', name: null };

t('sans remplacement, la recette est rendue telle quelle', () => {
  assert.equal(applySwaps(recipe, []), recipe);
  assert.equal(applySwaps(recipe, undefined), recipe);
});
t('le remplaçant prend la place de l’original, à l’échelle des portions', () => {
  const r = needs([coco], 4);
  assert.equal(r['Crème fraîche'], undefined);
  assert.equal(r['Lait de coco'].totalQty, 200);
  assert.equal(needs([coco], 2)['Lait de coco'].totalQty, 100);
});
t('« sans » retire la ligne des besoins', () => {
  assert.equal(needs([sans])['Carotte'], undefined);
  assert.equal(applySwaps(recipe, [sans]).ingredients.length, 2);
});
t('la recette de la bibliothèque n’est pas modifiée', () => {
  applySwaps(recipe, [coco, sans]);
  assert.equal(recipe.ingredients.length, 3);
  assert.equal(recipe.ingredients[0].label, 'Crème fraîche');
});
t('un remplaçant basique ne va pas dans les courses', () => {
  const r = needs([{ i: 1, from: 'Carottes', name: 'Huile', qty: 2, unit: 'cs', servings: 4 }]);
  assert.equal(r['Huile'].isStaple, true);
});
t('la fiche garde toutes les lignes, avec leur état', () => {
  const l = swapLines(recipe, [coco, sans]);
  assert.deepEqual(l.map(x => [x.i, !!x.swap, x.ing?.label ?? null]), [[0, true, 'Lait de coco'], [1, true, null], [2, false, 'Sel']]);
});
t('recette modifiée : la ligne est retrouvée par son libellé, sinon ignorée', () => {
  const moved = { ...recipe, ingredients: [...recipe.ingredients].reverse() };
  assert.equal(applySwaps(moved, [coco]).ingredients[2].label, 'Lait de coco');
  const gone = { ...recipe, ingredients: recipe.ingredients.slice(1) };
  assert.equal(applySwaps(gone, [coco]).ingredients.length, 2);
  assert.equal(countSwaps(gone, [coco]), 0);
});
t('setSwap remplace le choix d’une ligne, clearSwap le retire', () => {
  const a = setSwap([coco], { ...coco, name: 'Yaourt' });
  assert.equal(a.length, 1);
  assert.equal(a[0].name, 'Yaourt');
  assert.deepEqual(clearSwap([coco, sans], 0, 'Crème fraîche'), [sans]);
});
t('quantité préremplie si l’unité convient, vide sinon', () => {
  const cream = { label: 'Crème fraîche', unit: 'ml', qty: 200 };
  assert.deepEqual([swapDefaults(cream, 'Lait de coco').qty, swapDefaults(cream, 'Lait de coco').unit], [200, 'ml']);
  const eggs = swapDefaults(cream, 'Œuf');
  assert.equal(eggs.qty, '');
  assert.notEqual(eggs.unit, 'ml');
  assert.equal(swapDefaults(cream, '').qty, 200);
});
t('un ingrédient « au goût » reste « au goût » par défaut', () => {
  const d = swapDefaults({ label: 'Sel', unit: 'au-gout', qty: null }, 'Poivre');
  assert.equal(d.unit, 'au-gout');
  assert.ok(d.units.includes('au-gout') && d.units.includes('cc'));
});

console.log(`${n} vérifications réussies`);
