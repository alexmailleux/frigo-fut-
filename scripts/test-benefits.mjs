// Rubrique « Bienfaits » : node scripts/test-benefits.mjs
import assert from 'node:assert/strict';
import { BENEFITS, BENEFIT_LEVELS } from '../js/benefits-data.js';
import { benefitsFor } from '../js/benefits-logic.js';
import { mapLibraryRow } from '../js/library-logic.js';
import { getIngredient, resolveIngredient } from '../js/ingredients-ref.js';
import { librarySqlBackup } from '../js/backup-logic.js';
import { SEASON } from '../js/season-data.js';

/* les 14 clés présentes en base depuis le lot A8 ont toutes un texte, un niveau et une source */
const KEYS = ['potassium', 'magnesium', 'folates', 'vitk', 'vitc', 'fibres', 'camomille', 'melisse', 'tilleul',
  'menthe', 'romarin', 'ortie', 'pissenlit_racine', 'pissenlit_feuille'];
assert.deepEqual(Object.keys(BENEFITS).sort(), [...KEYS].sort());
for (const [k, b] of Object.entries(BENEFITS)) {
  assert.ok(BENEFIT_LEVELS[b.level], k);
  assert.ok(b.title && b.text && b.source.label, k);
  assert.match(b.source.url, /^https:\/\//, k);
  if (b.level === 'tradition') {
    assert.ok(b.caution, `précaution obligatoire pour une plante : ${k}`);
    for (const n of b.ingredients) assert.ok(getIngredient(n), `${k} : ${n} inconnu au référentiel`);
  }
}

/* la base → l'app */
const row = (bienfaits) => ({ id: 'x', title: 'X', base_servings: 4, tags: [], ingredients: [], steps: [], bienfaits });
assert.deepEqual(mapLibraryRow(row([{ k: 'vitc', p: 70, i: 'Orange' }])).benefits, [{ k: 'vitc', p: 70, i: 'Orange' }]);
assert.equal('benefits' in mapLibraryRow(row([])), false);
assert.equal('benefits' in mapLibraryRow(row(undefined)), false);

const line = (name) => ({ name, label: name, qty: 1, unit: 'g' });
const recipe = (names, benefits, tags = []) => ({ ingredients: names.map(line), benefits, tags });

/* aucun bienfait, recette ajoutée par le foyer, clé inconnue : rien */
assert.deepEqual(benefitsFor(null), []);
assert.deepEqual(benefitsFor({ ingredients: [] }), []);
assert.deepEqual(benefitsFor(recipe(['Panais'], [{ k: 'inconnu' }])), []);

/* nutriments : chiffre et source principale */
const panais = benefitsFor(recipe(['Panais', 'Pomme'], [{ k: 'vitk', p: 45, i: 'Panais' }, { k: 'fibres', g: 8 }]));
assert.deepEqual(panais.map((b) => b.key), ['vitk', 'fibres']);
assert.equal(panais[0].figure, 'Environ 45 % de l’apport de référence par portion. Principale source : Panais.');
assert.equal(panais[1].figure, 'Environ 8 g de fibres par portion.');
assert.equal(panais[1].level, 'repere');

/* ingrédient retiré ou remplacé : son bienfait disparaît */
assert.deepEqual(benefitsFor(recipe(['Pomme'], [{ k: 'vitk', p: 45, i: 'Panais' }])), []);
assert.deepEqual(benefitsFor(recipe(['Menthe'], [{ k: 'ortie' }, { k: 'menthe' }])), []);

/* plante : précaution toujours là ; dans un plat, l'avertissement « pas démontré » en plus */
const [soupe] = benefitsFor(recipe(['Ortie', 'Pomme de terre'], [{ k: 'ortie' }], ['Soupe']));
assert.ok(soupe.caution.includes('12 ans'));
assert.ok(soupe.note.includes('tisane'));
const [tisane] = benefitsFor(recipe(['Feuilles d\'ortie séchées'], [{ k: 'ortie' }], ['Boisson']));
assert.equal(tisane.note, '');

/* la sauvegarde .sql de la bibliothèque garde les bienfaits */
const sql = librarySqlBackup([{ id: 'x', title: 'X', baseServings: 4, benefits: [{ k: 'fibres', g: 9 }] }]);
assert.match(sql, /review_notes, bienfaits\)/);
assert.match(sql, /e->'bienfaits'/);
assert.match(sql, /bienfaits = excluded\.bienfaits/);
assert.ok(sql.includes('"bienfaits":[{"k":"fibres","g":9}]'));

/* les 27 ingrédients du lot A8 sont au référentiel, et les produits frais ont leur saison */
const A8 = ['Radis noir', 'Chou-rave', 'Chou de Milan', 'Pâtisson', 'Persil tubéreux', 'Cerfeuil tubéreux', 'Crosne',
  'Ortie', 'Oseille', 'Pourpier', 'Pissenlit', 'Claytone', 'Rhubarbe', 'Cassis', 'Groseille', 'Mûre', 'Coing',
  'Châtaigne', 'Carvi', 'Sarriette', 'Livèche', 'Menthe poivrée', 'Mélisse séchée', 'Tilleul séché',
  'Camomille séchée', 'Feuilles d\'ortie séchées', 'Racine de pissenlit séchée'];
assert.equal(A8.length, 27);
for (const n of A8) assert.deepEqual([resolveIngredient(n).status, resolveIngredient(n).ingredient], ['exact', n]);
assert.equal(SEASON['Pâtisson'][11], 'R');   // décembre
assert.equal(SEASON['Pâtisson'][0], '.');    // plus « de saison » en janvier

console.log('OK — rubrique Bienfaits');
