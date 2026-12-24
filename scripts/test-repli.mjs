// node scripts/test-repli.mjs
// Rayons repliés des Courses et du Frigo : mémorisés sur l'appareil, rouverts pendant une recherche.
import assert from 'node:assert/strict';
import { cleanFoldPrefs, toggleFolded, isRayonOpen } from '../js/repli-logic.js';

// Première fois (rien de mémorisé) : tout est ouvert, dans les deux onglets
assert.deepEqual(cleanFoldPrefs(null), { courses: [], frigo: [] });
assert.deepEqual(cleanFoldPrefs(undefined), { courses: [], frigo: [] });
// Mémoire abîmée : retour au défaut, sans planter
assert.deepEqual(cleanFoldPrefs('abc'), { courses: [], frigo: [] });
assert.deepEqual(cleanFoldPrefs({ courses: 'Autres', frigo: [3, null, 'Autres', 'Autres'] }), { courses: [], frigo: ['Autres'] });
// Ce qui a été replié revient tel quel, chaque onglet séparément
assert.deepEqual(cleanFoldPrefs({ courses: ['Viandes & poissons'], frigo: ['Autres'] }),
  { courses: ['Viandes & poissons'], frigo: ['Autres'] });

// Un toucher replie, un second rouvre ; la liste d'origine n'est pas modifiée
const none = [];
const one = toggleFolded(none, 'Autres');
assert.deepEqual(one, ['Autres']);
assert.deepEqual(none, []);
assert.deepEqual(toggleFolded(one, 'Autres'), []);

// Ouvert sauf s'il est replié ; une recherche rouvre tout
assert.equal(isRayonOpen([], 'Autres', ''), true);
assert.equal(isRayonOpen(['Autres'], 'Autres', ''), false);
assert.equal(isRayonOpen(['Autres'], 'Autres', '   '), false);
assert.equal(isRayonOpen(['Autres'], 'Autres', 'riz'), true);

console.log('OK — rayons repliés');
