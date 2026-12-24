// node scripts/test-tris.mjs — tris des recettes, des courses et du Frigo
import assert from 'node:assert/strict';
import { sortRecipes, sortGroups, cleanSortPrefs } from '../js/tri-logic.js';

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


// Courses et Frigo
const G = (name, ...items) => ({ name, items: items.map((n) => ({ name: n })) });
const groups = [G('Fruits & légumes', 'Poireau', 'Échalote', 'Ail'), G('Autres', 'Zeste', 'Algue'), G('Viandes & poissons', 'Veau'), G('Produits laitiers & œufs', 'Lait'), G('Épicerie & féculents', 'Riz')];
const AISLES = ['Épicerie & féculents', 'Fruits & légumes', 'Produits laitiers & œufs', 'Viandes & poissons', 'Autres'];
t('rayons alphabétiques, « Autres » à la fin, dans les deux sens', () => {
  for (const dir of ['asc', 'desc']) assert.deepEqual(sortGroups(groups, dir).map((g) => g.name), AISLES);
});
t('articles A→Z dans chaque rayon', () => assert.deepEqual(sortGroups(groups, 'asc')[1].items.map((i) => i.name), ['Ail', 'Échalote', 'Poireau']));
t('articles Z→A dans chaque rayon', () => assert.deepEqual(sortGroups(groups, 'desc')[1].items.map((i) => i.name), ['Poireau', 'Échalote', 'Ail']));
t('les groupes reçus ne sont pas modifiés (fenêtre vide-frigo)', () => {
  const before = JSON.stringify(groups); sortGroups(groups, 'desc'); assert.equal(JSON.stringify(groups), before);
});
t('Courses et Frigo : choix indépendants, défaut A→Z', () => {
  assert.deepEqual([cleanSortPrefs(null).courses, cleanSortPrefs(null).frigo], ['asc', 'asc']);
  const p = cleanSortPrefs({ courses: 'desc', frigo: 'nimporte' });
  assert.deepEqual([p.courses, p.frigo], ['desc', 'asc']);
});
t('anciennes préférences (3.2, recettes seules) toujours lues', () => assert.deepEqual(cleanSortPrefs({ recipes: { by: 'name', dir: 'desc' } }), { recipes: { by: 'name', dir: 'desc' }, courses: 'asc', frigo: 'asc' }));

// v0.8 : tri « De saison »
t('de saison d\'abord, puis la part de saison ; sans produit au milieu ; à égalité nom A→Z', () => {
  const list = [{ id: 'hors', title: 'A' }, { id: 'oui2', title: 'D' }, { id: 'moitie', title: 'C' }, { id: 'rien', title: 'B' }, { id: 'oui1', title: 'C' }];
  const seasonShares = { hors: 0, oui2: 1, moitie: 0.75, rien: null, oui1: 1 };
  assert.deepEqual(sortRecipes(list, { by: 'season', seasonShares }).map((r) => r.id), ['oui1', 'oui2', 'moitie', 'rien', 'hors']);
  assert.deepEqual(sortRecipes(list, { by: 'season', dir: 'desc', seasonShares }).map((r) => r.id), ['hors', 'rien', 'moitie', 'oui1', 'oui2']);
});
t('le tri « De saison » est mémorisé', () => assert.equal(cleanSortPrefs({ recipes: { by: 'season' } }).recipes.by, 'season'));

if (failures.length) { console.error('ÉCHECS (' + failures.length + ') :\n' + failures.join('\n')); process.exit(1); }
console.log('OK — tris');
