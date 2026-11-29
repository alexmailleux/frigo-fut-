import assert from 'node:assert/strict';
import { registerCustomIngredients, resolveIngredient, suggestIngredients, rayonOf, allowedUnits, unitOptionsFor, templateAcceptsType, getIngredient, isNewIngredient } from '../js/ingredients-ref.js';
assert.equal(isNewIngredient('zorbaglu pimente'), true);
registerCustomIngredients([{ name: 'Zorbaglu pimente', rayon: 'Épicerie & féculents', units: ['cc', 'g', 'pot', 'xx'] }, { name: 'Carotte', rayon: 'Autres', units: ['g'] }]);
assert.equal(resolveIngredient('zorbaglu pimente').status, 'exact');
assert.equal(resolveIngredient('zorbagli pimente').status, 'corrected');
assert.equal(rayonOf('Zorbaglu pimente'), 'Épicerie & féculents');
assert.deepEqual(allowedUnits('Zorbaglu pimente'), ['cc', 'g', 'pot']); // 3 max
assert.ok(suggestIngredients('zorbag').includes('Zorbaglu pimente'));
assert.notEqual(rayonOf('Carotte'), 'Autres'); // le référentiel prime
assert.equal(getIngredient('Zorbaglu pimente').type, 'custom');
assert.ok(!templateAcceptsType('tpl-soupe', 'custom'));
registerCustomIngredients([{ name: 'Mauvais', rayon: 'Inconnu', units: ['g'] }]);
assert.equal(isNewIngredient('zorbaglu pimente'), true); // liste remplacée
assert.equal(resolveIngredient('Mauvais').status === 'exact', false); // rayon invalide ignoré
console.log('custom OK');
