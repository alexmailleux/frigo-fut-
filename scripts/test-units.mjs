// v0.7 : conversions, conditionnements, Frigo fusionné. node scripts/test-units.mjs
import assert from 'node:assert/strict';
import { toBase, stockKey, packFor, mergeFridge, subtractionPlan } from '../js/units-logic.js';
import { PACKAGING } from '../js/packaging-data.js';
import { aggregateRecipeLines } from '../js/recipe-lines.js';
import { mergeShoppingLines, resolvePurchase } from '../js/courses-logic.js';
import { getIngredient, unitOptionsFor } from '../js/ingredients-ref.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} != ${b}`);

// Chaque nom de la table existe dans le référentiel (sinon l'entrée serait morte).
for (const name of Object.keys(PACKAGING)) assert.ok(getIngredient(name) || name === 'Persil plat', name);

// Conversions
near(toBase('Concentré de tomate', 'cs', 2).qty, 32);
near(toBase('Concentré de tomate', 'boîte', 1).qty, 70);
near(toBase('Oignon', 'g', 230).qty, 2);
near(toBase('Pomme de terre', 'kg', 1.5).qty, 1500);
near(toBase('Carotte', 'kg', 1).qty, 10);
near(toBase('Lait', 'l', 1).qty, 1000);
assert.deepEqual(toBase('Harissa', 'cc', 2), { unit: 'cc', qty: 2 }); // sans équivalence : inchangé
assert.deepEqual(toBase('Paleron', 'kg', 1), { unit: 'g', qty: 1000 });
assert.equal(stockKey('Lait de coco', 'boîte'), stockKey('Lait de coco', 'ml'));

// Conditionnements
assert.deepEqual(packFor('Lait de coco', 'ml', 300), { count: 1, label: 'boîte', size: 400, unit: 'ml', total: 400 });
assert.equal(packFor('Lait de coco', 'ml', 800).count, 2);
assert.equal(packFor('Lait de coco', 'ml', 801).count, 3);
assert.equal(packFor('Riz rond', 'g', 600).total, 1000);
assert.equal(packFor('Oignon', 'pièce', 2), null);
assert.equal(packFor('Lait de coco', 'ml', 0), null);

// Recettes : deux unités d'un même ingrédient font une seule ligne ; les basiques ne changent pas
const recipe = (id, ingredients) => ({ recipe: { id, title: id, baseServings: 4, ingredients }, servings: 4 });
const needs = aggregateRecipeLines([
  recipe('a', [{ name: 'Lait de coco', unit: 'ml', qty: 200 }, { name: 'Beurre', unit: 'cs', qty: 1 }]),
  recipe('b', [{ name: 'Lait de coco', unit: 'boîte', qty: 1 }])
]);
const coco = needs.filter((n) => n.name === 'Lait de coco');
assert.equal(coco.length, 1);
near(coco[0].totalQty, 600);
assert.equal(needs.find((n) => n.name === 'Beurre').unit, 'cs');

// Frigo : lignes d'origine fusionnées à la lecture
const raw = {
  'concentre de tomate|boite': { key: 'concentre de tomate|boite', name: 'Concentré de tomate', unit: 'boîte', qty: 1 },
  'concentre de tomate|g': { key: 'concentre de tomate|g', name: 'Concentré de tomate', unit: 'g', qty: 30 },
  'harissa|cc': { key: 'harissa|cc', name: 'Harissa', unit: 'cc', qty: 1 }
};
const view = mergeFridge(raw);
assert.equal(Object.keys(view).length, 2);
near(view['concentre de tomate|g'].qty, 100);
assert.equal(view['concentre de tomate|g'].rawKeys.length, 2);
assert.equal(view['harissa|cc'].unit, 'cc');

// Cuisiner : on retire ligne après ligne, dans l'unité de chaque ligne
assert.deepEqual(subtractionPlan(view['concentre de tomate|g'], raw, 32),
  [{ key: 'concentre de tomate|boite', qty: 0.46 }]);
assert.deepEqual(subtractionPlan(view['concentre de tomate|g'], raw, 80),
  [{ key: 'concentre de tomate|boite', remove: true }, { key: 'concentre de tomate|g', qty: 10 }]);
assert.deepEqual(subtractionPlan(view['harissa|cc'], raw, 1), [{ key: 'harissa|cc', remove: true }]);

// Courses : ajout manuel converti, achat du conditionnement entier
const [line] = mergeShoppingLines([], [{ id: 'm', name: 'Lait de coco', unit: 'boîte', qty: 2 }]);
assert.equal(line.unit, 'ml');
assert.equal(line.buyQty, 800);
const bought = resolvePurchase({ ...line, buyQty: 500, pack: packFor('Lait de coco', 'ml', 500) }, 'Lait de coco');
assert.deepEqual(bought, { key: 'lait de coco|ml', name: 'Lait de coco', unit: 'ml', qty: 800 });

// Unités proposées dans les champs
assert.ok(unitOptionsFor('Lait').includes('l'));
assert.ok(unitOptionsFor('Riz').includes('kg'));
assert.ok(unitOptionsFor('Moutarde').includes('ml'));
console.log('OK units');
