// v0.6 — bibliothèque en base : conversion, copie locale, rafraîchissement.
import assert from 'node:assert/strict';
import { RECIPES } from '../js/recipes-data.js';
import { librarySqlBackup, backupFileName } from '../js/backup-logic.js';
import {
  mapLibraryRow, sortLibrary, readLibraryCache, writeLibraryCache, refreshLibrary,
  replaceLibraryRecipe, LIBRARY_CACHE_KEY,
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

console.log('test-library : OK');
