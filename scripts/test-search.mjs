import assert from 'node:assert/strict';
import { searchGroups, missingBasics } from '../js/search-logic.js';
import { registerCustomIngredients } from '../js/ingredients-ref.js';

registerCustomIngredients([{ name: 'Kombucha', rayon: 'Autres', units: ['ml'] }]);

const groups = [
  { name: 'Fruits & légumes', items: [{ name: 'Carotte' }, { name: 'Courgette' }, { name: 'Persil' }] },
  { name: 'Viandes & poissons', items: [{ name: 'Blanc de poulet' }, { name: 'Chorizo' }] },
  { name: 'Produits laitiers & œufs', items: [{ name: 'Lait' }, { name: 'Œufs' }, { name: 'Parmesan' }] },
  { name: 'Épicerie & féculents', items: [{ name: 'Lait de coco' }, { name: 'Riz' }, { name: 'Spaghetti' }] },
  { name: 'Autres', items: [{ name: 'Kombucha' }, { name: 'Essuie-tout' }] }
];
const found = (q) => searchGroups(groups, q).flatMap((g) => g.items.map((i) => i.name));

// Recherche vide : tout, rayons inchangés
assert.deepEqual(searchGroups(groups, ''), groups);
assert.deepEqual(searchGroups(groups, '   '), groups);

// Pendant la frappe : début d'un mot, sans accents ni casse, les rayons vides disparaissent
assert.deepEqual(found('cour'), ['Courgette']);
assert.deepEqual(found('POUL'), ['Blanc de poulet']);
assert.deepEqual(found('ri'), ['Riz']); // pas « Chorizo »
assert.deepEqual(searchGroups(groups, 'riz').map((g) => g.name), ['Épicerie & féculents']);

// Pluriels, accents, ligature
assert.deepEqual(found('carottes'), ['Carotte']);
assert.deepEqual(found('oeuf'), ['Œufs']);
assert.deepEqual(found('œufs'), ['Œufs']);

// Plusieurs mots, dans n'importe quel ordre
assert.deepEqual(found('lait coco'), ['Lait de coco']);
assert.deepEqual(found('coco lait'), ['Lait de coco']);
assert.deepEqual(found('lait'), ['Lait', 'Lait de coco']);

// Petites fautes, noms connus ou ajoutés par le foyer
assert.deepEqual(found('spagheti'), ['Spaghetti']);
assert.deepEqual(found('courgete'), ['Courgette']);
assert.deepEqual(found('kombucha'), ['Kombucha']);

// Rien
assert.deepEqual(searchGroups(groups, 'xyzxyz'), []);

// Basiques introuvables dans l'onglet : on les signale, une seule fois chacun
const staples = [{ name: 'Sel' }, { name: 'Sel' }, { name: "Huile d'olive" }, { name: 'Beurre' }];
const basics = (q, g = groups) => missingBasics(staples, searchGroups(g, q), q);
assert.deepEqual(basics('sel'), ['Sel']);
assert.deepEqual(basics('huile'), ["Huile d'olive"]);
assert.deepEqual(basics(''), []);
assert.deepEqual(basics('courgette'), []);
// déjà présent dans l'onglet : pas de renvoi
assert.deepEqual(basics('beurre', [{ name: 'Produits laitiers & œufs', items: [{ name: 'Beurre' }] }]), []);

console.log('search OK');
