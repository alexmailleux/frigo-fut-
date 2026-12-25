// v0.10 : « à vérifier », « Toujours là ? », « Cuisiné ? ». node scripts/test-frigo-auto.mjs
import assert from 'node:assert/strict';
import {
  shelfDays, freshness, checkBeforeShopping, daysBeforeAutoCook, isDue, autoCookCutoff,
  recipeUsage, ideaUsage, deductionPlan
} from '../js/frigo-logic.js';
import { mergeFridge } from '../js/units-logic.js';
import { registerCustomIngredients } from '../js/ingredients-ref.js';

const now = new Date(2027, 0, 20, 10, 0);
const daysAgo = (n, h = 12) => new Date(2027, 0, 20 - n, h).toISOString();

// Délais choisis par Alex le 25/12/2026
const expected = {
  Saumon: 3, 'Lardons': 5, 'Jambon': 5, 'Pain de campagne': 4, Courgette: 7, Persil: 7, Banane: 10,
  Yaourt: 10, Gouda: 10, Tofu: 10, 'Pâte brisée': 10, 'Pomme de terre': 30, Oignon: 30, Ail: 30, Carotte: 30,
  Beurre: 30, 'Œuf': 30, 'Grana Padano': 30, "Lait d'avoine": 120, Spaghetti: 120, 'Lait de coco': 120,
  'Papier toilette': 120
};
for (const [name, days] of Object.entries(expected)) assert.equal(shelfDays(name), days, name);
assert.equal(shelfDays('Saumon', true), 120);

// Ingrédients ajoutés par le foyer : le délai suit le rayon
registerCustomIngredients([
  { name: 'haché porc veau', rayon: 'Viandes & poissons', units: ['g'] },
  { name: 'filet de maquereau maison', rayon: 'Viandes & poissons', units: ['g'] },
  { name: 'Essuie-tout', rayon: 'Autres', units: ['pièce'] }
]);
assert.equal(shelfDays('haché porc veau'), 5);
assert.equal(shelfDays('filet de maquereau maison'), 3);
assert.equal(shelfDays('Essuie-tout'), 120);

assert.deepEqual(freshness({ name: 'Saumon', seenAt: daysAgo(3) }, now), { age: 3, frozen: false, stale: true });
assert.equal(freshness({ name: 'Saumon', seenAt: daysAgo(2) }, now).stale, false);
assert.equal(freshness({ name: 'Saumon', seenAt: daysAgo(40), frozen: true }, now).stale, false);
assert.equal(freshness({ name: 'Saumon' }, now).stale, false); // sans date : rien à signaler

// Vue fusionnée : date la plus récente ; congelé seulement si toutes les lignes le sont
const raw = {
  'saumon|g': { key: 'saumon|g', name: 'Saumon', unit: 'g', qty: 200, seenAt: daysAgo(9), frozen: true },
  'riz|g': { key: 'riz|g', name: 'Riz jasmin', unit: 'g', qty: 700, seenAt: daysAgo(20), frozen: false },
  'oeuf|piece': { key: 'oeuf|piece', name: 'Œuf', unit: 'pièce', qty: 6, seenAt: daysAgo(1), frozen: false },
  'courgette|piece': { key: 'courgette|piece', name: 'Courgette', unit: 'pièce', qty: 2, seenAt: daysAgo(12), frozen: false }
};
const fridge = mergeFridge(raw);
const keyOf = (name) => Object.values(fridge).find((i) => i.name === name).key;
assert.equal(fridge[keyOf('Saumon')].frozen, true);

const needs = ['Saumon', 'Riz jasmin', 'Œuf', 'Courgette'].map((name) => ({ key: keyOf(name), name, isStaple: false }));
const list = checkBeforeShopping(needs, fridge, {}, now);
assert.deepEqual(list.map((x) => x.name), ['Courgette', 'Riz jasmin', 'Saumon']); // l'œuf date d'hier
assert.equal(list[0].stale, true);
// Quantité de courses fixée à la main, basique, « au goût » : la liste ne dépend pas du Frigo.
assert.equal(checkBeforeShopping(needs, fridge, { [keyOf('Courgette')]: { qty: 1 } }, now).length, 2);
assert.equal(checkBeforeShopping([{ ...needs[3], isAuGout: true }], fridge, {}, now).length, 0);

// 7 jours
assert.equal(daysBeforeAutoCook(daysAgo(5), now), 2);
assert.equal(isDue(daysAgo(6, 0), now), false);
assert.equal(isDue(daysAgo(7, 23), now), true);
assert.equal(isDue(undefined, now), false);
assert.ok(daysAgo(7, 23) < autoCookCutoff(now));
assert.ok(!(daysAgo(6, 0) < autoCookCutoff(now)));

// Ce qu'un plat retire, et de quoi le remettre
const recipe = { baseServings: 4, ingredients: [
  { name: 'Courgette', label: 'Courgette', unit: 'pièce', qty: 4 },
  { name: 'Riz jasmin', label: 'Riz jasmin', unit: 'g', qty: 300 },
  { name: 'Sel', label: 'Sel', unit: 'au-gout', qty: null }
] };
const used = recipeUsage(recipe, 2);
assert.equal(used.size, 2);
const plan = deductionPlan(used, fridge, raw);
assert.deepEqual(plan.map((p) => [p.name, p.qty, p.remove]), [['Courgette', 2, true], ['Riz jasmin', 150, false]]);
assert.equal(plan[0].seenAt, raw['courgette|piece'].seenAt);

// Idée : quantité inconnue = tout l'article
const idea = ideaUsage([{ key: keyOf('Riz jasmin'), name: 'Riz jasmin', unit: 'g', qty: 0 }]);
assert.equal(idea.get(keyOf('Riz jasmin')), null);
assert.deepEqual(deductionPlan(idea, fridge, raw).map((p) => [p.qty, p.remove]), [[700, true]]);

console.log('OK test-frigo-auto');
