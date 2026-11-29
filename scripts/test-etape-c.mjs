// node scripts/test-etape-c.mjs — noms unifiés (courses, Frigo, « Cuisiné ») et liste unique des basiques
import assert from 'node:assert/strict';
import { RECIPES } from '../js/recipes-data.js';
import { lineName, isBasicLine, normalizeRecipe, aggregateRecipeLines, namesOverlap } from '../js/recipe-lines.js';
import { getIngredient, isStaple, recipeHasIngredient, registerCustomIngredients } from '../js/ingredients-ref.js';

const failures = [];
const t = (label, fn) => { try { fn(); } catch (e) { failures.push(label + ' : ' + e.message.split('\n').slice(0, 4).join(' ')); } };
const name = (a, b) => t(`nom « ${a} » -> ${b}`, () => assert.equal(lineName(a), b));
const basic = (label, unit, want) => t(`${want ? 'basique' : 'à acheter'} : ${label} [${unit}]`, () => assert.equal(isBasicLine(label, unit), want));

// Noms
name('Carottes', 'Carotte'); name('carottes', 'Carotte'); name("Gousses d'ail", 'Ail'); name('Cubes de tomates', 'Tomates en cubes (conserve)');
name('Riz pour risotto', 'Riz à risotto'); name('coriandre en poudre', 'Coriandre'); name('Penne', 'Penne');
name('Persil plat et menthe frais', 'Persil plat et menthe frais'); name('Sel et poivre', 'Sel et poivre'); // composés inchangés
name('carote', 'Carotte'); name('Truc inconnu', 'Truc inconnu');

// Liste unique des basiques
basic('Bouillon de volaille', 'l', true); basic('cubes de bouillon de poule', 'pièce', true); basic('Huile', 'cs', true); basic('Eau bouillante', 'ml', true);
basic('Sel et poivre', 'au-gout', true); basic('Vinaigre de vin blanc', 'cs', true); basic('curry', 'au-gout', true);
basic('sucre roux', 'cs', false); basic('Moutarde', 'cs', false); basic('Vinaigre japonais', 'cs', false); basic('Safran jaune', 'pincée', false);
basic("Selles d'agneau ou morceaux tendres désossés", 'pièce', false); basic('Beurre végétal', 'cs', false);
basic('oignon piqué de clous de girofle', 'pièce', false); basic('Poireau', 'pièce', false); basic('Veau', 'g', false);
t('le drapeau « staple » des recettes ne compte plus', () => { const r = normalizeRecipe({ ingredients: [{ name: 'sucre roux', unit: 'cs', qty: 1, staple: true }] }); assert.equal(isBasicLine(r.ingredients[0].label, 'cs'), false); });
// Règle des herbes
basic('coriandre en poudre', 'cs', true); basic('Thym séché', 'sachet', true); basic('Coriandre et gingembre en poudre', 'au-gout', true);
basic('Épices (muscade, gingembre, coriandre, cannelle...)', 'au-gout', true);
basic('Coriandre fraîche', 'cc', false); basic('feuilles de coriandre hachées', 'cs', false); basic('coriandre fraîche (feuilles)', 'g', false);
basic('Coriandre', 'cc', true); basic('Thym', 'pincée', true); basic('Thym', 'branche', false); basic('Coriandre', 'bouquet', false);
basic('persil pour décorer', 'au-gout', false); basic('graines de coriandre', 'cc', true); basic('Persil plat', 'cc', false);
// Ingrédient ajouté par le foyer : jamais basique
registerCustomIngredients([{ name: 'Spirelli', rayon: 'Épicerie & féculents', units: ['g'] }]);
basic('Spirelli', 'g', false); basic('Truc inconnu', 'cc', false);

// Recettes normalisées : le libellé d'origine est gardé pour la fiche
t('normalizeRecipe', () => {
  const src = { id: 'x', ingredients: [{ name: 'Carottes', unit: 'pièce', qty: 2 }] };
  const r = normalizeRecipe(src);
  assert.deepEqual([r.ingredients[0].name, r.ingredients[0].label], ['Carotte', 'Carottes']);
  assert.equal(src.ingredients[0].name, 'Carottes', 'source modifiée');
  assert.equal(normalizeRecipe(r).ingredients[0].label, 'Carottes', 'pas stable');
});
t('toutes les recettes : noms stables et connus ou composés', () => {
  for (const r of RECIPES) for (const i of normalizeRecipe(r).ingredients) {
    assert.equal(lineName(i.name), i.name, i.label + ' -> ' + i.name);
    if (i.name !== i.label) assert.ok(getIngredient(i.name), i.name);
  }
});
t('le filtre donne les mêmes recettes avant et après normalisation', () => {
  for (const chip of ['Carotte', 'Ail', 'Coriandre', 'Pâtes', 'Beurre', 'Riz', 'tranche', 'poule']) {
    const a = RECIPES.filter((r) => recipeHasIngredient(r.ingredients, chip)).map((r) => r.id);
    const b = RECIPES.filter((r) => recipeHasIngredient(normalizeRecipe(r).ingredients, chip)).map((r) => r.id);
    assert.deepEqual(b, a, chip);
  }
});

// Agrégation des besoins
const rec = (id, ...ings) => normalizeRecipe({ id, title: id, baseServings: 2, ingredients: ings.map(([n, qty, unit]) => ({ name: n, qty, unit })) });
t('« Carottes » et « carottes » = une seule ligne', () => {
  const out = aggregateRecipeLines([{ recipe: rec('a', ['Carottes', 2, 'pièce']), servings: 2 }, { recipe: rec('b', ['carottes', 3, 'pièce']), servings: 4 }]);
  assert.equal(out.length, 1);
  assert.deepEqual([out[0].key, out[0].name, out[0].totalQty, out[0].sources.length], ['carotte|piece', 'Carotte', 8, 2]);
});
t('herbe sèche et fraîche dans la même unité : seule la fraîche est à acheter', () => {
  for (const order of [[0, 1], [1, 0]]) {
    const recipes = [rec('a', ['coriandre en poudre', 2, 'cc']), rec('b', ['Coriandre fraîche', 1, 'cc'])];
    const out = aggregateRecipeLines(order.map((i) => ({ recipe: recipes[i], servings: 2 })));
    assert.deepEqual(out.map((o) => [o.isStaple, o.totalQty]).sort(), [[false, 1], [true, 2]]);
  }
});

// Rapprochement avec le Frigo : par mots entiers
for (const [a, b, want] of [['Ail', 'Bouillon de volaille', false], ['Sel', "Selle d'agneau", false], ['Riz', 'Riz basmati', true], ['Carotte', 'carottes', true], ['Eau', 'Poireau', false]]) {
  t(`rapprochement ${a} / ${b}`, () => assert.equal(namesOverlap(a, b), want));
}

console.log(failures.length ? failures.map((f) => '✗ ' + f).join('\n') + `\n${failures.length} échec(s)` : 'OK — étape C');
process.exit(failures.length ? 1 : 0);
