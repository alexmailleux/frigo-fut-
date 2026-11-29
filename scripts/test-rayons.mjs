// node scripts/test-rayons.mjs
import { rayonOf } from '../js/ingredients-ref.js';
import { categorizeIngredient } from '../js/utils.js';
let fail = 0;
const R = (n) => rayonOf(n) || categorizeIngredient(n);
const cases = [
  ['Champignons', 'Fruits & légumes'], ['Champignons de Paris', 'Fruits & légumes'], ['Parmesan râpé', 'Produits laitiers & œufs'],
  ['Parmigiano Reggiano AOP', 'Produits laitiers & œufs'], ['Toastinettes', 'Produits laitiers & œufs'], ['Lait de coco', 'Épicerie & féculents'],
  ['Crème de coco', 'Épicerie & féculents'], ['Laitue', 'Fruits & légumes'], ['Beurre', 'Produits laitiers & œufs'], ['Miel', 'Épicerie & féculents'],
  ['Moutarde', 'Épicerie & féculents'], ['Oignons hachés', 'Fruits & légumes'], ['Persil haché', 'Fruits & légumes'], ['Semoule complète', 'Épicerie & féculents'],
  ['Boulgour haché fin', 'Épicerie & féculents'], ['Cubes de bouillon de bœuf', 'Épicerie & féculents'], ['Concentré de tomate', 'Épicerie & féculents'],
  ['Pommes de terre', 'Fruits & légumes'], ['carote', 'Fruits & légumes'], ['Poulet', 'Viandes & poissons'], ['Œufs', 'Produits laitiers & œufs'],
  ['Tofu', 'Autres'], ['chose bizarre zzq', 'Autres'],
];
for (const [n, want] of cases) { const got = R(n); if (got !== want) { fail++; console.log('✗', n, '=>', got, 'attendu', want); } }
console.log(fail ? fail + ' échec(s)' : 'OK — rayons (' + cases.length + ' cas)');
process.exit(fail ? 1 : 0);
