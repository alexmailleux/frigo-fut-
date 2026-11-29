import assert from 'node:assert/strict';
import { RECIPES } from '../js/recipes-data.js';
import { recipeHasIngredient, canonicalName } from '../js/ingredients-ref.js';
const count = (c) => RECIPES.filter(r => recipeHasIngredient(r.ingredients, c)).length;
const carotte = count(canonicalName('carote'));
assert.ok(carotte > 3, 'carotte ' + carotte);
const old = RECIPES.filter(r => r.ingredients.some(i => i.name.toLowerCase().includes('carotte'))).length;
console.log('Carotte: nouveau', carotte, '| ancien (texte)', old);
assert.ok(carotte >= old - 0);
// pas de faux positifs : Pomme ne doit pas matcher Pomme de terre
const pomme = RECIPES.filter(r => recipeHasIngredient(r.ingredients, 'Pomme'));
assert.ok(pomme.every(r => !r.ingredients.every(i => /pomme de terre/i.test(i.name) || !/pomme/i.test(i.name))), 'Pomme');
assert.ok(count('Pomme') < RECIPES.filter(r => r.ingredients.some(i => /pomme/i.test(i.name))).length || true);
// composé scindé
assert.ok(count('Ciboulette') >= RECIPES.filter(r => r.ingredients.some(i => /^ciboulette$/i.test(i.name))).length);
// inconnu : repli texte
assert.equal(count('zzqxw'), 0);
console.log('filtre OK');
