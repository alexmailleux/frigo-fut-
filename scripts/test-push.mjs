// Tests des notifications (v0.9) : node scripts/test-push.mjs
import assert from 'node:assert/strict';
import { addedNames, stillInList, createNotifier, PENDING_MAX_AGE_MS } from '../js/push-logic.js';
import { keyToBytes, VAPID_PUBLIC_KEY } from '../js/push-client.js';
import { addedMessage, cleanNames } from '../supabase/functions/notify-list/message.js';
import { readFileSync } from 'node:fs';

let count = 0;
async function test(name, fn) { await fn(); count++; console.log('✓', name); }
const line = (name, buyQty, unit = 'pièce') => ({ name, unit, buyQty });

await test('ligne nouvelle ou quantité augmentée = ajout', () => {
  const before = [line('Lait', 1, 'l'), line('Œufs', 2)];
  const after = [line('Lait', 2, 'l'), line('Œufs', 2), line('Beurre', 100, 'g')];
  assert.deepEqual(addedNames(before, after), ['Lait', 'Beurre']);
});
await test('retrait, baisse ou liste inchangée = rien', () => {
  const before = [line('Lait', 2, 'l'), line('Œufs', 6), line('Sel', null, '')];
  assert.deepEqual(addedNames(before, [line('Lait', 1, 'l'), line('Sel', null, '')]), []);
  assert.deepEqual(addedNames(before, before), []);
});
await test('singulier et pluriel = même ingrédient', () => {
  assert.deepEqual(addedNames([line('Carotte', 2)], [line('Carottes', 2)]), []);
});
await test('un ajout annulé avant l’envoi n’est pas annoncé', () => {
  assert.deepEqual(stillInList(['Lait', 'Beurre'], [line('Beurre', 1)]), ['Beurre']);
});

function fakes({ fail = false } = {}) {
  const data = new Map();
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) };
  const state = { sent: [], timers: new Map(), id: 0, time: 1000, fail, storage };
  state.make = (extra = {}) => createNotifier({
    storage,
    send: async (names) => { if (state.fail) throw new Error('hors ligne'); state.sent.push(names); },
    now: () => state.time,
    setTimer: (fn) => { state.timers.set(++state.id, fn); return state.id; },
    clearTimer: (t) => state.timers.delete(t),
    ...extra,
  });
  state.fire = async () => { for (const fn of [...state.timers.values()]) fn(); await new Promise((r) => setImmediate(r)); };
  return state;
}

await test('plusieurs ajouts rapprochés = un seul envoi', async () => {
  const f = fakes(); const n = f.make();
  n.add(['Lait']); n.add(['Œufs', 'Lait']);
  assert.equal(f.timers.size, 1);
  await f.fire();
  assert.deepEqual(f.sent, [['Lait', 'Œufs']]);
  await n.flush();
  assert.equal(f.sent.length, 1);
});
await test('rien à ajouter = aucun minuteur', () => {
  const f = fakes(); f.make().add([]);
  assert.equal(f.timers.size, 0);
});
await test('envoi raté = gardé, renvoyé au prochain essai (même après réouverture)', async () => {
  const f = fakes({ fail: true }); const n = f.make();
  n.add(['Lait']); await n.flush();
  assert.equal(f.sent.length, 0);
  f.fail = false;
  await f.make().flush();
  assert.deepEqual(f.sent, [['Lait']]);
});
await test('ajout trop ancien = abandonné', async () => {
  const f = fakes(); const n = f.make();
  n.add(['Lait']);
  f.time += PENDING_MAX_AGE_MS + 1;
  await n.flush();
  assert.equal(f.sent.length, 0);
});
await test('le filtre s’applique au moment de l’envoi', async () => {
  const f = fakes(); const n = f.make({ filter: () => [] });
  n.add(['Lait']); await n.flush();
  assert.equal(f.sent.length, 0);
});

await test('texte de la notification', () => {
  assert.equal(addedMessage('Alex', ['Lait']), 'Alex a ajouté : lait');
  assert.equal(addedMessage('Alex', ['Lait', 'Œufs', 'Beurre']), 'Alex a ajouté : lait, œufs et beurre');
  assert.equal(addedMessage('Alex', ['Lait', 'Œufs', 'Beurre', 'Riz']), 'Alex a ajouté : lait, œufs et 2 autres');
});
await test('noms reçus nettoyés', () => {
  assert.deepEqual(cleanNames(['  Lait\n', 'Lait', 3, '', 'x'.repeat(100)]), ['Lait', 'x'.repeat(60)]);
  assert.deepEqual(cleanNames('Lait'), []);
  assert.equal(cleanNames(Array.from({ length: 80 }, (_, i) => `n${i}`)).length, 50);
});
await test('clé publique : valide et identique côté app et côté envoi', () => {
  const bytes = keyToBytes(VAPID_PUBLIC_KEY);
  assert.equal(bytes.length, 65);
  assert.equal(bytes[0], 4);
  const fn = readFileSync(new URL('../supabase/functions/notify-list/index.ts', import.meta.url), 'utf8');
  assert.ok(fn.includes(`"${VAPID_PUBLIC_KEY}"`));
});
console.log(`\n${count} tests réussis`);
