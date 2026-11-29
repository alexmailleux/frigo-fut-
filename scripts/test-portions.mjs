// node scripts/test-portions.mjs — bouton des portions
import assert from 'node:assert/strict';
import { nextServings } from '../js/recipe-lines.js';

const failures = [];
const t = (label, fn) => { try { fn(); } catch (e) { failures.push(label + ' : ' + e.message.split('\n').slice(0, 4).join(' ')); } };

t('« − » fonctionne à 8, 10 et 50', () => { assert.equal(nextServings(8, -1), 7); assert.equal(nextServings(10, -1), 9); assert.equal(nextServings(50, -1), 49); });
t('« + » n\'a pas de maximum', () => { assert.equal(nextServings(6, 1), 7); assert.equal(nextServings(8, 1), 9); assert.equal(nextServings(99, 1), 100); });
t('minimum 1', () => { assert.equal(nextServings(2, -1), 1); assert.equal(nextServings(1, -1), 1); });

if (failures.length) { console.error('ÉCHECS (' + failures.length + ') :\n' + failures.join('\n')); process.exit(1); }
console.log('OK — portions');
