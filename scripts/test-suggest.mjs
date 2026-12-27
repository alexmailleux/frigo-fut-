// v0.8 : saisons et suggestions de la semaine. node scripts/test-suggest.mjs
import assert from 'node:assert/strict';
import { SEASON, YEAR_ROUND } from '../js/season-data.js';
import { getIngredient } from '../js/ingredients-ref.js';
import { seasonInfo, weekKey, rankSuggestions, fillSlots, PAGE_SIZE, recipeSeasons, matchesSeasonFilter, SEASON_FILTERS } from '../js/suggest-logic.js';

const line = (name, qty = 1, unit = 'pièce') => ({ name, label: name, qty, unit });
const recipe = (id, ingredients, tags = ['Plat principal']) => ({ id, title: id, tags, baseServings: 4, ingredients });

const JUILLET = 6, DECEMBRE = 11;
const NOW = new Date(2026, 11, 24); // jeudi 24 décembre 2026
const PROTEINS = ['Poulet', 'Bœuf', 'Végétarien'];
const ORIGINS = ['Italienne', 'Belge'];

/* ---------------------------------------------------------------- table des saisons */
for (const [name, months] of Object.entries(SEASON)) {
  assert.ok(getIngredient(name), `inconnu au référentiel : ${name}`);
  assert.match(months, /^[RC.]{12}$/, name);
}
for (const name of YEAR_ROUND) assert.ok(getIngredient(name) && !SEASON[name], name);

/* ---------------------------------------------------------------- saison d'une recette */
const ratatouille = recipe('rata', [line('Tomate'), line('Courgette'), line('Oignon')]);
assert.deepEqual(seasonInfo(ratatouille, DECEMBRE), { total: 2, inSeason: 0, share: 0, isSeasonal: false });
assert.equal(seasonInfo(ratatouille, JUILLET).isSeasonal, true);
// les produits disponibles toute l'année ne comptent ni pour ni contre (choix d'Alex, 24/12/2026)
assert.deepEqual(seasonInfo(recipe('o', [line('Oignon'), line('Carotte'), line('Pomme de terre')]), DECEMBRE),
  { total: 0, inSeason: 0, share: null, isSeasonal: false });
// conserves, concentré, surgelés et imports : ignorés
assert.equal(seasonInfo(recipe('c', [
  { name: 'Tomates concassées', label: 'Tomates concassées', qty: 1, unit: 'boîte' },
  { name: 'Concentré de tomate', label: 'concentré de tomates', qty: 1, unit: 'cs' },
  { name: 'Épinards', label: 'Épinards surgelés', qty: 1, unit: 'g' },
  line('Citron'), line('Avocat')
]), DECEMBRE).total, 0);
// mélange : la part de saison, sans la marque 🌿
assert.deepEqual(seasonInfo(recipe('m', [line('Poireau'), line('Tomate')]), DECEMBRE),
  { total: 2, inSeason: 1, share: 0.5, isSeasonal: false });
// deux lignes du même produit ne comptent qu'une fois
assert.equal(seasonInfo(recipe('d', [line('Poireau'), line('Poireau')]), DECEMBRE).total, 1);

/* ---------------------------------------------------------------- saisons d'une recette (filtre) */
assert.deepEqual(SEASON_FILTERS.map((f) => f.key), ['now', 'printemps', 'ete', 'automne', 'hiver', 'annee']);
assert.deepEqual(recipeSeasons(ratatouille), { keys: ['ete', 'automne'], allYear: false, label: 'Été · Automne' });
// aucun produit saisonnier, ou des produits de toute l'année : « toute l'année », dans aucune des 4 saisons
for (const r of [recipe('p', [line('Pâtes'), line('Oignon')]), recipe('e', [line('Épinards')])]) {
  assert.deepEqual(recipeSeasons(r), { keys: [], allYear: true, label: 'Toute l’année' });
}
// aucune saison n'a 2 mois communs : un seul suffit (mai pour le printemps, juin pour l'été)
assert.equal(recipeSeasons(recipe('r', [line('Asperge'), line('Petit pois')])).label, 'Printemps · Été');
// jamais de saison en même temps : aucune saison
const melange = recipe('x', [line('Asperge'), line('Butternut')]);
assert.deepEqual(recipeSeasons(melange), { keys: [], allYear: false, label: '' });
assert.equal(matchesSeasonFilter(null, recipeSeasons(melange)), true);
assert.equal(matchesSeasonFilter('ete', recipeSeasons(ratatouille)), true);
assert.equal(matchesSeasonFilter('hiver', recipeSeasons(ratatouille)), false);
assert.equal(matchesSeasonFilter('annee', recipeSeasons(ratatouille)), false);
assert.equal(matchesSeasonFilter('now', recipeSeasons(ratatouille), seasonInfo(ratatouille, DECEMBRE)), false);
assert.equal(matchesSeasonFilter('now', recipeSeasons(ratatouille), seasonInfo(ratatouille, JUILLET)), true);

/* ---------------------------------------------------------------- numéro de semaine */
assert.equal(weekKey(new Date(2026, 11, 21)), weekKey(new Date(2026, 11, 27))); // lundi = dimanche
assert.notEqual(weekKey(new Date(2026, 11, 27)), weekKey(new Date(2026, 11, 28)));
assert.equal(weekKey(new Date(2027, 0, 1)), '2026-S53');

/* ---------------------------------------------------------------- qui est proposé */
const rank = (recipes, extra = {}) => rankSuggestions({ recipes, now: NOW, proteinTags: PROTEINS, originTags: ORIGINS, ...extra });
const ids = (list) => list.map((s) => s.id);
const ago = (days) => new Date(2026, 11, 24 - days, 12).toISOString();

const pool = [
  recipe('plat', [line('Poireau')]),
  recipe('soupe', [line('Poireau')], ['Soupe']),
  recipe('dessert', [line('Poire')], ['Dessert']),
  recipe('accompagnement', [line('Poireau')], ['Accompagnement']),
  recipe('semaine', [line('Poireau')]),
  recipe('masquee', [line('Poireau')]),
  recipe('recente', [line('Poireau')]),
  recipe('ancienne', [line('Poireau')])
];
const got = rank(pool, {
  week: [{ recipe: pool[4], servings: 4 }],
  hidden: ['masquee'],
  cookStats: { recente: { count: 1, last: ago(5) }, ancienne: { count: 2, last: ago(40) } }
});
assert.deepEqual(ids(got).sort(), ['ancienne', 'plat', 'soupe']);
assert.ok(got.find((s) => s.id === 'ancienne').reasons.includes('🕰️ pas cuisiné depuis 40 jours'));
assert.ok(got.find((s) => s.id === 'plat').reasons.includes('🌿 de saison'));

/* ---------------------------------------------------------------- saison */
assert.equal(rank([ratatouille, recipe('poireaux', [line('Poireau')])])[0].id, 'poireaux');

/* ---------------------------------------------------------------- Frigo */
const pair = [recipe('sans', [line('Poireau')]), recipe('avec', [line('Poireau'), line('Lardons', 100, 'g'), line('Feta', 100, 'g')])];
const fridge = [{ name: 'Lardons', unit: 'g', qty: 200 }, { name: 'Feta', unit: 'g', qty: 100 }];
const withFridge = rank(pair, { fridge });
assert.equal(withFridge[0].id, 'avec');
assert.ok(withFridge[0].reasons.includes('🧊 utilise 2 articles du Frigo'));
// basiques, oignon et ail du Frigo ne comptent pas
const basics = rank([recipe('b', [line('Sel', 1, 'pincée'), line('Oignon'), line('Ail', 1, 'gousse')])], {
  fridge: [{ name: 'Sel', unit: 'g', qty: 500 }, { name: 'Oignon', unit: 'pièce', qty: 3 }, { name: 'Ail', unit: 'gousse', qty: 5 }]
});
assert.ok(!basics[0].reasons.some((r) => r.startsWith('🧊')));

// un légume hors saison déjà au Frigo ne pénalise plus : mieux vaut le finir (sans la marque 🌿)
// même recette (donc même part de hasard), un seul article du Frigo utilisé dans les deux cas
const courgette = [recipe('cl', [line('Courgette'), line('Lardons', 100, 'g')])];
const [owned] = rank(courgette, { fridge: [{ name: 'Courgette', unit: 'pièce', qty: 2 }] });
const [bought] = rank(courgette, { fridge: [{ name: 'Lardons', unit: 'g', qty: 100 }] });
assert.equal(Math.round(owned.score - bought.score), 16);
assert.ok(!owned.reasons.includes('🌿 de saison'));

/* ---------------------------------------------------------------- restes d'un paquet entamé */
const gratin = recipe('gratin', [line('Crème liquide', 50, 'ml')]);
const autres = [recipe('rien', [line('Poireau')]), recipe('creme', [line('Poireau'), line('Crème liquide', 100, 'ml')])];
const rest = rank([gratin, ...autres], { week: [{ recipe: gratin, servings: 4 }] });
assert.equal(rest[0].id, 'creme');
assert.ok(rest[0].reasons.includes('♻️ finit : Crème liquide'));
// le Frigo couvre déjà la semaine : aucun paquet à entamer
const covered = rank([gratin, ...autres], {
  week: [{ recipe: gratin, servings: 4 }], fridge: [{ name: 'Crème liquide', unit: 'ml', qty: 50 }]
});
assert.ok(!covered.some((s) => s.reasons.some((r) => r.startsWith('♻️'))));

/* ---------------------------------------------------------------- goûts */
const fav = rank([recipe('a', [line('Poireau')]), recipe('b', [line('Poireau')])], { favorites: ['b'] });
assert.equal(fav[0].id, 'b');
assert.ok(fav[0].reasons.includes('❤️ favori'));

/* ---------------------------------------------------------------- variété et pages */
const many = [
  ...Array.from({ length: 10 }, (_, i) => recipe(`poulet${i}`, [line('Poireau')], ['Plat principal', 'Poulet'])),
  ...Array.from({ length: 3 }, (_, i) => recipe(`vege${i}`, [line('Poireau')], ['Plat principal', 'Végétarien'])),
  ...Array.from({ length: 3 }, (_, i) => recipe(`boeuf${i}`, [line('Poireau')], ['Plat principal', 'Bœuf']))
];
const all = rank(many);
assert.equal(all.length, 16);
assert.equal(new Set(ids(all)).size, 16);
const first = ids(all.slice(0, PAGE_SIZE));
assert.ok(first.filter((id) => id.startsWith('poulet')).length <= 3, first.join());

// « Autres idées » : jamais une recette déjà montrée, même si la semaine a changé entre-temps
const second = ids(rank(many, { seen: first, week: [{ recipe: many.find((r) => r.id === first[0]), servings: 4 }] }));
assert.ok(second.length && !second.some((id) => first.includes(id)), second.join());
// tout a été montré : on recommence
assert.equal(rank(many, { seen: ids(all) }).length, 16);
assert.deepEqual(rank([], { seen: ['x'] }), []);

// 👎 : la remplaçante prend la place de la recette écartée, les autres ne bougent pas
const r = (id) => ({ id });
assert.deepEqual(ids(fillSlots(['a', 'b', 'c'], [r('c'), r('d'), r('a'), r('e')], 3)), ['a', 'd', 'c']);
// rien de figé : on suit le classement
assert.deepEqual(ids(fillSlots([], [r('a'), r('b'), r('c'), r('d')], 3)), ['a', 'b', 'c']);
// plus de candidate : la liste raccourcit
assert.deepEqual(ids(fillSlots(['a', 'b', 'c'], [r('c'), r('a')], 3)), ['a', 'c']);

// même semaine : même liste sur les deux téléphones ; la semaine suivante elle change
assert.deepEqual(ids(rank([...many].reverse())), ids(all));
assert.notDeepEqual(ids(rank(many, { now: new Date(2026, 11, 29) })), ids(all));

/* ---------------------------------------------------------------- « Ne plus proposer », sur l'appareil */
const memory = {};
globalThis.localStorage = { getItem: (k) => memory[k] ?? null, setItem: (k, v) => { memory[k] = String(v); }, removeItem: (k) => { delete memory[k]; } };
globalThis.window = {};
const { createStore } = await import('../js/store.js');
const store = createStore();
assert.deepEqual(await store.getHiddenSuggestions(), []);
assert.deepEqual(await store.hideSuggestion('a'), ['a']);
assert.deepEqual(await store.hideSuggestion('a'), ['a']); // deux fois : une seule entrée
assert.deepEqual(await store.hideSuggestion('b'), ['a', 'b']);
assert.deepEqual(await store.unhideSuggestion('a'), ['b']);
assert.deepEqual(await store.getHiddenSuggestions(), ['b']);

console.log('test-suggest : OK');
