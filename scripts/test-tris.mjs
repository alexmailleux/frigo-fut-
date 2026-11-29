// node scripts/test-tris.mjs — tris des recettes, des courses et du Frigo
import assert from 'node:assert/strict';
import { sortRecipes, cleanSortPrefs } from '../js/tri-logic.js';

const failures = [];
const t = (label, fn) => { try { fn(); } catch (e) { failures.push(label + ' : ' + e.message.split('\n').slice(0, 6).join(' ')); } };
const R = (id, title, prepMinutes, difficulty) => ({ id, title, prepMinutes, difficulty });
const lib = [R('c', 'Curry', 30, 'Facile'), R('a', 'Âne en daube', 90, 'Moyen'), R('z', 'Zaalouk', null, 'Avancé'), R('b', 'Bo bun', 30, 'Facile'), R('e', 'Épinards', 10, 'Facile')];
const ids = (o) => sortRecipes(lib, o).map((r) => r.id).join('');

t('par défaut : ordre de la bibliothèque', () => assert.equal(ids({ by: null, dir: 'asc' }), 'cazbe'));
t('par défaut inversé', () => assert.equal(ids({ by: null, dir: 'desc' }), 'ebzac'));
t('nom A→Z, accents compris', () => assert.equal(ids({ by: 'name', dir: 'asc' }), 'abcez'));
t('nom Z→A', () => assert.equal(ids({ by: 'name', dir: 'desc' }), 'zecba'));
t('durée croissante, égalité par nom, inconnue à la fin', () => assert.equal(ids({ by: 'duration', dir: 'asc' }), 'ebcaz'));
t('durée décroissante, égalité toujours A→Z, inconnue à la fin', () => assert.equal(ids({ by: 'duration', dir: 'desc' }), 'abcez'));
t('difficulté croissante, égalité par nom', () => assert.equal(ids({ by: 'difficulty', dir: 'asc' }), 'bceaz'));
t('difficulté décroissante, égalité toujours A→Z', () => assert.equal(ids({ by: 'difficulty', dir: 'desc' }), 'zabce'));
t('favoris en haut, triés entre eux dans le sens choisi', () => assert.equal(ids({ by: 'name', dir: 'desc', favorites: ['a', 'c'] }), 'caze' + 'b'));
const counts = { c: 1, a: 3, z: 1, b: 3, e: 2 };
t('Frigo : plus d\'ingrédients d\'abord, tri choisi à égalité', () => assert.equal(ids({ by: 'name', dir: 'asc', fridgeCounts: counts }), 'abecz'));
t('Frigo : le sens n\'inverse pas le classement Frigo', () => assert.equal(ids({ by: 'name', dir: 'desc', fridgeCounts: counts }), 'baezc'));
t('Frigo + par défaut : ordre de la bibliothèque à égalité', () => assert.equal(ids({ by: null, dir: 'asc', fridgeCounts: counts }), 'abecz'));
t('favoris au-dessus du classement Frigo', () => assert.equal(ids({ by: null, dir: 'asc', fridgeCounts: counts, favorites: ['c'] }), 'cabez'));
t('la liste reçue n\'est pas modifiée', () => { sortRecipes(lib, { by: null, dir: 'desc' }); assert.equal(lib.map((r) => r.id).join(''), 'cazbe'); });
t('préférences absentes ou abîmées : valeurs par défaut', () => {
  for (const bad of [null, undefined, 'x', 42, {}, { recipes: { by: 'prix', dir: 'haut' } }])
    assert.deepEqual(cleanSortPrefs(bad).recipes, { by: null, dir: 'asc' });
});
t('préférences valides conservées', () => assert.deepEqual(cleanSortPrefs({ recipes: { by: 'duration', dir: 'desc' } }).recipes, { by: 'duration', dir: 'desc' }));

if (failures.length) { console.error('ÉCHECS (' + failures.length + ') :\n' + failures.join('\n')); process.exit(1); }
console.log('OK — tris');
