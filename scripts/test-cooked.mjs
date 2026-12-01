// node scripts/test-cooked.mjs — journal des cuissons, périodes, classements, tris (v0.5.4)
import assert from 'node:assert/strict';
import { periodRange, inRange, statsByRef, latestEntry, ranking, distinctRecipes, breakdown, formatCookDate, UNSPECIFIED, daysSince, forgottenRecipes, FORGOTTEN_DAYS, FORGOTTEN_MAX } from '../js/cooked-logic.js';
import { sortRecipes, cleanSortPrefs } from '../js/tri-logic.js';

const failures = [];
const t = (label, fn) => { try { fn(); } catch (e) { failures.push(label + ' : ' + e.message.split('\n').slice(0, 6).join(' ')); } };
const day = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const D = (y, m, d, h = 12) => new Date(y, m - 1, d, h);
const E = (id, kind, refId, date) => ({ id, kind, refId, cookedAt: date.toISOString() });

// Mardi 1er décembre 2026, 13 h
const now = D(2026, 12, 1, 13);

t('semaine : lundi 30/11 au dimanche 06/12', () => {
  const r = periodRange('week', now);
  assert.equal(day(r.start), '2026-11-30'); assert.equal(day(r.end), '2026-12-07');
});
t('semaine un dimanche : commence le lundi précédent', () => {
  const r = periodRange('week', D(2026, 12, 6));
  assert.equal(day(r.start), '2026-11-30');
});
t('mois civil', () => { const r = periodRange('month', now); assert.equal(day(r.start), '2026-12-01'); assert.equal(day(r.end), '2027-01-01'); });
t('30 derniers jours : aujourd\'hui + 29 jours', () => { const r = periodRange('last30', now); assert.equal(day(r.start), '2026-11-02'); assert.equal(day(r.end), '2026-12-02'); });
t('année civile', () => { const r = periodRange('year', now); assert.equal(day(r.start), '2026-01-01'); assert.equal(day(r.end), '2027-01-01'); });
t('12 derniers mois', () => { const r = periodRange('last12', now); assert.equal(day(r.start), '2025-12-02'); assert.equal(day(r.end), '2026-12-02'); });
t('depuis toujours : pas de borne', () => assert.equal(periodRange('all', now), null));
t('période au choix : fin incluse, dates inversées remises dans l\'ordre', () => {
  const r = periodRange('custom', now, { start: '2026-11-10', end: '2026-11-01' });
  assert.equal(day(r.start), '2026-11-01'); assert.equal(day(r.end), '2026-11-11');
});
t('période au choix : une seule borne', () => {
  const r = periodRange('custom', now, { start: '2026-11-10', end: '' });
  assert.equal(day(r.start), '2026-11-10'); assert.equal(r.end, null);
});

const log = [
  E('1', 'recipe', 'r1', D(2026, 11, 3)),
  E('2', 'recipe', 'r1', D(2026, 11, 28)),
  E('3', 'recipe', 'r2', D(2026, 12, 1, 9)),
  E('4', 'idea', 'tpl-soupe', D(2026, 11, 30)),
  E('5', 'recipe', 'gone', D(2025, 6, 1)),
  E('6', 'recipe', 'r2', D(2026, 11, 28))
];

t('filtre par période', () => assert.deepEqual(inRange(log, periodRange('month', now)).map((e) => e.id), ['3']));
t('nombre et dernière date par recette', () => {
  const s = statsByRef(log, 'recipe');
  assert.equal(s.r1.count, 2); assert.equal(s.r1.last, D(2026, 11, 28).toISOString());
  assert.equal(s.r2.count, 2); assert.equal(s.r2.last, D(2026, 12, 1, 9).toISOString());
  assert.equal(s['tpl-soupe'], undefined);
});
t('dernière entrée d\'un plat', () => assert.equal(latestEntry(log, 'recipe', 'r1').id, '2'));
t('dernière entrée absente', () => assert.equal(latestEntry(log, 'idea', 'tpl-wok'), null));
t('classement : plus cuisiné, puis plus récent ; recettes supprimées écartées', () => {
  assert.deepEqual(ranking(log, 'recipe', (id) => id !== 'gone').map((x) => x.refId), ['r2', 'r1']);
});
t('recettes différentes (supprimées comprises)', () => assert.equal(distinctRecipes(log), 3));
t('répartition par tag : multi-tags, Non précisé à la fin, idées exclues', () => {
  const recipes = { r1: { tags: ['Poulet', 'Française'] }, r2: { tags: ['Poulet', 'Végétarien'] } };
  const b = breakdown(log, (id) => recipes[id], ['Poulet', 'Végétarien', 'Bœuf']);
  assert.deepEqual(b, [{ label: 'Poulet', count: 4 }, { label: 'Végétarien', count: 2 }, { label: UNSPECIFIED, count: 1 }]);
});
t('date courte, année ajoutée hors année en cours', () => {
  assert.equal(formatCookDate(D(2026, 3, 5).toISOString(), now), '05/03');
  assert.equal(formatCookDate(D(2025, 12, 24).toISOString(), now), '24/12/2025');
  assert.equal(formatCookDate(null, now), '');
});

// Tris
const R = (id, title) => ({ id, title });
const lib = [R('c', 'Curry'), R('a', 'Âne'), R('z', 'Zaalouk'), R('b', 'Bo bun')];
const stats = { a: { count: 3, last: D(2026, 11, 1).toISOString() }, b: { count: 1, last: D(2026, 11, 20).toISOString() }, c: { count: 3, last: D(2026, 10, 1).toISOString() } };
const ids = (o) => sortRecipes(lib, { cookStats: stats, ...o }).map((r) => r.id).join('');
t('popularité ↑ : plus cuisinées d\'abord, égalité par nom', () => assert.equal(ids({ by: 'popularity', dir: 'asc' }), 'acbz'));
t('popularité ↓ : moins cuisinées d\'abord', () => assert.equal(ids({ by: 'popularity', dir: 'desc' }), 'zbac'));
t('dernière cuisson ↑ : la plus ancienne d\'abord, jamais à la fin', () => assert.equal(ids({ by: 'lastCooked', dir: 'asc' }), 'cabz'));
t('dernière cuisson ↓ : la plus récente d\'abord, jamais à la fin', () => assert.equal(ids({ by: 'lastCooked', dir: 'desc' }), 'bacz'));
t('favoris toujours en haut', () => assert.equal(ids({ by: 'popularity', dir: 'asc', favorites: ['z'] }), 'zacb'));
t('nouveaux tris mémorisables', () => {
  assert.equal(cleanSortPrefs({ recipes: { by: 'popularity' } }).recipes.by, 'popularity');
  assert.equal(cleanSortPrefs({ recipes: { by: 'lastCooked' } }).recipes.by, 'lastCooked');
});

// Plats oubliés (v0.5.5)
t('jours écoulés : jours calendaires, heure locale', () => {
  assert.equal(daysSince(D(2026, 12, 1, 8).toISOString(), now), 0);
  assert.equal(daysSince(D(2026, 11, 30, 23).toISOString(), now), 1);
  assert.equal(daysSince(D(2026, 11, 1).toISOString(), now), 30);
  assert.equal(daysSince(D(2025, 12, 1).toISOString(), now), 365);
});
t('jours écoulés : passage à l\'heure d\'été sans décalage', () => {
  assert.equal(daysSince(D(2026, 3, 28).toISOString(), D(2026, 3, 30, 9)), 2);
});
t('seuil et maximum par défaut', () => { assert.equal(FORGOTTEN_DAYS, 30); assert.equal(FORGOTTEN_MAX, 5); });
{
  const flog = [
    E('a1', 'recipe', 'old', D(2026, 9, 1)), E('a2', 'recipe', 'old', D(2026, 9, 10)),
    E('b1', 'recipe', 'oldest', D(2026, 8, 1)),
    E('c1', 'recipe', 'tie1', D(2026, 10, 15)),
    E('d1', 'recipe', 'tie2', D(2026, 10, 15, 18)), E('d2', 'recipe', 'tie2', D(2026, 10, 2)),
    E('e1', 'recipe', 'recent', D(2026, 11, 20)), E('e2', 'recipe', 'recent', D(2026, 8, 1)),
    E('f1', 'recipe', 'limit', D(2026, 11, 1)), E('g1', 'recipe', 'under', D(2026, 11, 2)),
    E('h1', 'recipe', 'inweek', D(2026, 7, 1)), E('i1', 'recipe', 'gone', D(2026, 7, 1)),
    E('j1', 'idea', 'tpl-soupe', D(2026, 6, 1))
  ];
  const opts = { now, exists: (id) => id !== 'gone', exclude: ['inweek'] };
  t('plats oubliés : 30 jours ou plus, plus ancienne d\'abord, égalité par nombre', () => {
    const r = forgottenRecipes(flog, { ...opts, limit: 10 });
    assert.deepEqual(r.map((x) => x.refId), ['oldest', 'old', 'tie2', 'tie1', 'limit']);
    assert.deepEqual(r[1], { refId: 'old', count: 2, last: D(2026, 9, 10).toISOString(), days: 82 });
  });
  t('plats oubliés : 5 au maximum par défaut', () => {
    const many = Array.from({ length: 8 }, (_, i) => E('m' + i, 'recipe', 'm' + i, D(2026, 1, 1 + i)));
    assert.equal(forgottenRecipes(many, { now }).length, 5);
    assert.deepEqual(forgottenRecipes(many, { now }).map((x) => x.refId), ['m0', 'm1', 'm2', 'm3', 'm4']);
  });
  t('plats oubliés : journal vide ou absent', () => {
    assert.deepEqual(forgottenRecipes([], { now }), []);
    assert.deepEqual(forgottenRecipes(null, { now }), []);
  });
  t('plats oubliés : seuil réglable', () => {
    assert.deepEqual(forgottenRecipes(flog, { ...opts, minDays: 100, limit: 10 }).map((x) => x.refId), ['oldest']);
  });
}

if (failures.length) { console.error('ÉCHECS :\n- ' + failures.join('\n- ')); process.exit(1); }
console.log('test-cooked : tout est bon');
