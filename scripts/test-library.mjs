// v0.6 — bibliothèque en base : conversion, copie locale, rafraîchissement.
import assert from 'node:assert/strict';
import { RECIPES } from '../js/recipes-data.js';
import { librarySqlBackup, backupFileName } from '../js/backup-logic.js';
import { readFileSync } from 'node:fs';
import {
  mapLibraryRow, sortLibrary, readLibraryCache, writeLibraryCache, refreshLibrary,
  replaceLibraryRecipe, LIBRARY_CACHE_KEY,
  splitWeekSelections, shouldRecheckLibrary, recheckLibrary,
} from '../js/library-logic.js';

// Même conversion que scripts/export-library-sql.mjs (fichier → ligne de la base).
const toRow = r => ({
  id: r.id, number: r.number, title: r.title, subtitle: r.subtitle, base_servings: r.baseServings,
  prep_minutes: r.prepMinutes, difficulty: r.difficulty, kcal: r.kcal, tags: r.tags, emoji: r.emoji,
  source: r.source, source_url: r.url, ingredients: r.ingredients, steps: r.steps, review_notes: r._aRevoir || [],
  updated_at: '2026-12-05T10:00:00Z',
});

// 1. Aller-retour fichier → base → app : recettes identiques, ordre d'origine conservé.
const fromDb = sortLibrary([...RECIPES].reverse().map(toRow).map(mapLibraryRow));
assert.equal(fromDb.length, 125);
assert.deepEqual(fromDb, RECIPES.map(r => ({ ...r })));

// 2. Copie locale
const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
const st = mem();
assert.equal(readLibraryCache(st), null);
assert.equal(writeLibraryCache(st, 's1', fromDb), true);
assert.deepEqual(readLibraryCache(st), { stamp: 's1', recipes: fromDb });
st.setItem(LIBRARY_CACHE_KEY, '{abîmé');
assert.equal(readLibraryCache(st), null);
const full = { getItem: () => null, setItem: () => { throw new Error('QuotaExceeded'); } };
assert.equal(writeLibraryCache(full, 's1', fromDb), false);

// 3. Rafraîchissement
let fetched = 0;
const fetchAll = async () => { fetched++; return fromDb; };
const fail = async () => { throw new Error('réseau'); };
const cached = { stamp: 's1', recipes: fromDb.slice(0, 3) };

let r = await refreshLibrary({ cached: null, fetchStamp: async () => 's1', fetchAll });
assert.equal(r.status, 'fresh'); assert.equal(r.recipes.length, 125); assert.equal(fetched, 1);

r = await refreshLibrary({ cached, fetchStamp: async () => 's1', fetchAll });
assert.equal(r.status, 'cache'); assert.equal(r.recipes.length, 3); assert.equal(fetched, 1, 'pas de rechargement si même date');

r = await refreshLibrary({ cached, fetchStamp: async () => 's2', fetchAll });
assert.equal(r.status, 'fresh'); assert.equal(r.stamp, 's2'); assert.equal(fetched, 2);

r = await refreshLibrary({ cached, fetchStamp: fail, fetchAll });
assert.equal(r.status, 'offline'); assert.equal(r.recipes.length, 3);

r = await refreshLibrary({ cached: null, fetchStamp: fail, fetchAll });
assert.equal(r.status, 'unavailable'); assert.deepEqual(r.recipes, []);

r = await refreshLibrary({ cached, fetchStamp: async () => 's2', fetchAll: fail });
assert.equal(r.status, 'offline');

r = await refreshLibrary({ cached: null, fetchStamp: async () => null, fetchAll: async () => [] });
assert.equal(r.status, 'unavailable', 'table vide = indisponible');

// 4. Remplacement après modification
const edited = { ...fromDb[1], title: 'Titre modifié' };
const after = replaceLibraryRecipe(fromDb, edited);
assert.equal(after[1].title, 'Titre modifié'); assert.equal(after.length, 125); assert.equal(fromDb[1].title, RECIPES[1].title);

// 5. Sauvegarde .sql restaurable : le JSON embarqué redonne exactement la bibliothèque.
const sql = librarySqlBackup(fromDb, new Date(2026, 11, 5));
const m = sql.match(/\$(frigox*)\$([\s\S]*)\$\1\$/);
assert.ok(m, 'bloc JSON trouvé');
const back = JSON.parse(m[2]).map(r => mapLibraryRow(r));
assert.deepEqual(back, RECIPES.map(r => ({ ...r })));
assert.match(sql, /on conflict \(id\) do update/);
assert.match(sql, /\(125 recettes\)/);
assert.equal(backupFileName('sql', new Date(2026, 11, 5)), 'frigo-fute-bibliotheque-2026-12-05.sql');

// 6. Incident du 07/12/2026 : un onglet resté ouvert avec une copie périmée de la bibliothèque
//    supprimait de la semaine, pour tout le foyer, les recettes ajoutées entre-temps (lot D).
//    La semaine ne doit plus jamais perdre une recette parce qu'une copie locale est ancienne.
const carbonara = { ...fromDb[0], id: 'carbonara-romaine-traditionnelle', number: 130, title: 'Carbonara romaine traditionnelle' };
const cookies = { ...fromDb[0], id: 'cookies-moelleux-aux-pepites-de-chocolat', number: 131, title: 'Cookies moelleux' };
const week = [
  { recipeId: fromDb[5].id, servings: 4 },
  { recipeId: carbonara.id, servings: 2 },
  { recipeId: cookies.id, servings: 6 },
];
const staleIds = new Set(fromDb.map(x => x.id));            // copie d'avant le lot D
let s = splitWeekSelections(week, id => staleIds.has(id));
assert.deepEqual(s.visible.map(x => x.recipeId), [fromDb[5].id], 'copie périmée : une seule recette affichée');
assert.deepEqual(s.hidden.map(x => x.recipeId), [carbonara.id, cookies.id], 'les deux autres sont masquées, pas perdues');
assert.equal(week.length, 3, 'la liste d\'origine n\'est pas modifiée');

// Garde-fou : la fonction qui filtre la semaine dans l'app ne doit plus supprimer en base.
const appSrc = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const start = appSrc.indexOf('async refreshWeekSelections()');
assert.ok(start > 0, 'refreshWeekSelections trouvée');
const body = appSrc.slice(start, appSrc.indexOf('async refreshOverrides()', start));
assert.ok(!/removeWeekSelection/.test(body), 'refreshWeekSelections ne supprime jamais en base');

// 7. Rechargement de la bibliothèque (une copie en mémoire est comparée à la base)
const dbAll = sortLibrary([...fromDb, carbonara, cookies]);
let calls = 0;
const fetchAll2 = async () => { calls++; return dbAll; };
const current = { stamp: 's1', recipes: fromDb };

let rc = await recheckLibrary({ current, fetchStamp: async () => 's2', fetchAll: fetchAll2 });
assert.equal(rc.changed, true); assert.equal(rc.recipes.length, 127); assert.equal(rc.stamp, 's2'); assert.equal(calls, 1);
const freshIds = new Set(rc.recipes.map(x => x.id));
s = splitWeekSelections(week, id => freshIds.has(id));
assert.equal(s.visible.length, 3, 'après rechargement, les trois recettes réapparaissent');
assert.equal(s.hidden.length, 0);

rc = await recheckLibrary({ current, fetchStamp: async () => 's1', fetchAll: fetchAll2 });
assert.equal(rc.changed, false); assert.equal(rc.status, 'cache'); assert.equal(calls, 1, 'même date : aucun rechargement');

rc = await recheckLibrary({ current, fetchStamp: fail, fetchAll: fetchAll2 });
assert.equal(rc.changed, false, 'base injoignable : on garde la copie en mémoire');
rc = await recheckLibrary({ current, fetchStamp: async () => 's2', fetchAll: fail });
assert.equal(rc.changed, false, 'rechargement échoué : on garde la copie en mémoire');

rc = await recheckLibrary({ current: { stamp: null, recipes: [] }, fetchStamp: async () => 's2', fetchAll: fetchAll2 });
assert.equal(rc.changed, true, 'rien en mémoire : on charge');

// 8. Au plus une vérification par minute
assert.equal(shouldRecheckLibrary(null, 1000), true);
assert.equal(shouldRecheckLibrary(0, 59999), false);
assert.equal(shouldRecheckLibrary(0, 60000), true);
assert.equal(shouldRecheckLibrary(100000, 100000 + 30000), false);

console.log('test-library : OK');
