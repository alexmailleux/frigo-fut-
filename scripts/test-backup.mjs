// node scripts/test-backup.mjs — sauvegarde téléchargeable (v0.5.5)
import assert from 'node:assert/strict';
import { BACKUP_FORMAT, BACKUP_SECTIONS, buildBackup, backupFileName, householdRecipes, recipesToText } from '../js/backup-logic.js';

const failures = [];
const t = (label, fn) => { try { fn(); } catch (e) { failures.push(label + ' : ' + e.message.split('\n').slice(0, 6).join(' ')); } };

const now = new Date(2026, 11, 1, 14, 5); // 01/12/2026 14:05, heure locale
const data = {
  customRecipes: [{ id: 'c1', title: 'Tarte', ingredients: [] }],
  recipeOverrides: { r1: { title: 'Curry modifié' } },
  favorites: ['r1', 'c1'],
  weekSelections: [{ recipeId: 'r1', servings: 4 }],
  weekIdeas: [],
  listOverrides: { removed: ['sel'], manual: [{ id: 'm1', name: 'Pain' }] },
  fridgeItems: { 'carotte|pièce': { key: 'carotte|pièce', name: 'Carotte', unit: 'pièce', qty: 3 } },
  quantityOverrides: {},
  customIngredients: [{ id: 'i1', name: 'Yuzu', rayon: 'Fruits & légumes', units: ['pièce'] }],
  cookedLog: [{ id: 'k1', kind: 'recipe', refId: 'r1', cookedAt: '2026-12-01T10:00:00.000Z' }],
  householdSettings: { defaultServings: 2 },
  hiddenSuggestions: ['r2']
};

t('format versionné, en-tête complet', () => {
  const b = buildBackup({ data, mode: 'supabase', familyName: 'Les Mailleux', now });
  assert.equal(BACKUP_FORMAT, 1);
  assert.equal(b.app, 'Frigo Futé');
  assert.equal(b.format, 1);
  assert.equal(b.exportedAt, now.toISOString());
  assert.equal(b.mode, 'supabase');
  assert.equal(b.familyName, 'Les Mailleux');
});
t('toutes les rubriques, dans l\'ordre, avec leur nombre d\'éléments', () => {
  const b = buildBackup({ data, mode: 'local', now });
  assert.deepEqual(Object.keys(b.data), BACKUP_SECTIONS);
  assert.deepEqual(b.counts, {
    customRecipes: 1, recipeOverrides: 1, favorites: 2, weekSelections: 1, weekIdeas: 0,
    listOverrides: 2, fridgeItems: 1, quantityOverrides: 0, customIngredients: 1, cookedLog: 1, householdSettings: 1, hiddenSuggestions: 1
  });
  assert.equal(b.familyName, null);
});
t('rubrique manquante : valeur vide du bon type', () => {
  const b = buildBackup({ data: {}, mode: 'local', now });
  assert.deepEqual(b.data.customRecipes, []);
  assert.deepEqual(b.data.recipeOverrides, {});
  assert.deepEqual(b.data.listOverrides, { removed: [], manual: [] });
  assert.deepEqual(b.data.householdSettings, { defaultServings: null });
  assert.equal(b.counts.householdSettings, 0);
});
t('copie indépendante des données de l\'app', () => {
  const b = buildBackup({ data, mode: 'local', now });
  b.data.favorites.push('x');
  assert.equal(data.favorites.length, 2);
});
t('rien de privé : ni e-mail ni code d\'invitation', () => {
  const json = JSON.stringify(buildBackup({ data: { ...data, email: 'a@b.c', invite_code: 'ABC123' }, mode: 'supabase', familyName: 'F', now }));
  assert.ok(!json.includes('a@b.c') && !json.includes('ABC123'));
});
t('noms de fichier datés (jour local)', () => {
  assert.equal(backupFileName('json', now), 'frigo-fute-sauvegarde-2026-12-01.json');
  assert.equal(backupFileName('txt', now), 'frigo-fute-recettes-2026-12-01.txt');
});

const recipes = [
  { id: 'r1', title: 'Curry', isCustom: false },
  { id: 'r2', title: 'Curry modifié', hasOverride: true, isCustom: false },
  { id: 'c2', title: 'Zébu', isCustom: true },
  { id: 'c1', title: 'Ail rôti', isCustom: true }
];
t('recettes du foyer : ajoutées et modifiées, par titre', () => {
  assert.deepEqual(householdRecipes(recipes).map((r) => r.id), ['c1', 'r2', 'c2']);
});

const tarte = {
  title: 'Tarte aux poireaux', subtitle: 'Simple et fondante', baseServings: 4, prepMinutes: 45, difficulty: 'Facile',
  isCustom: true, tags: ['Végétarien', 'Française'], sourceUrl: 'https://exemple.be/tarte',
  ingredients: [
    { name: 'Poireau', label: 'Poireaux émincés', qty: 3, unit: 'pièce' },
    { name: 'Crème', label: 'Crème fraîche', qty: 20, unit: 'cl' },
    { name: 'Sel', label: 'Sel', qty: null, unit: 'au-gout' }
  ],
  steps: ['Émincer les poireaux.', 'Cuire 30 min.']
};
t('texte lisible d\'une recette', () => {
  const txt = recipesToText([tarte], now);
  assert.ok(txt.startsWith('Frigo Futé — recettes du foyer (01/12/2026)'));
  assert.ok(txt.includes('TARTE AUX POIREAUX'));
  assert.ok(txt.includes('Simple et fondante'));
  assert.ok(txt.includes('4 portions · 45 min · Facile · recette ajoutée'));
  assert.ok(txt.includes('Tags : Végétarien, Française'));
  assert.ok(txt.includes('Source : https://exemple.be/tarte'));
  assert.ok(txt.includes('- 3 pièces Poireaux émincés'), txt);
  assert.ok(txt.includes('- au goût Sel'), txt);
  assert.ok(txt.includes('1. Émincer les poireaux.\n2. Cuire 30 min.'));
});
t('recette modifiée signalée, champs absents omis', () => {
  const txt = recipesToText([{ title: 'X', baseServings: 6, hasOverride: true, ingredients: [], steps: [] }], now);
  assert.ok(txt.includes('6 portions · recette de la bibliothèque modifiée'), txt);
  assert.ok(!txt.includes('Tags') && !txt.includes('Source') && !txt.includes('undefined'));
});
t('aucune recette du foyer', () => {
  assert.ok(recipesToText([], now).includes('Aucune recette ajoutée ou modifiée.'));
});

if (failures.length) { console.error('ÉCHECS :\n- ' + failures.join('\n- ')); process.exit(1); }
console.log('test-backup : tout est bon');
