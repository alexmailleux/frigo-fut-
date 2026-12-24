/**
 * push-logic.js — v0.9
 * Logique des notifications « liste de courses » (testable avec Node) :
 * ce qui vient d'être ajouté, et le regroupement des ajouts avant l'envoi.
 */
import { canonicalName, normText } from './ingredients-ref.js';

export const GROUP_DELAY_MS = 60 * 1000;            // un seul message, 1 min après le dernier ajout
export const PENDING_MAX_AGE_MS = 24 * 3600 * 1000; // au-delà, un ajout non envoyé est abandonné
const PENDING_KEY = 'ff_push_pending';

const lineId = (l) => `${normText(canonicalName(l.name))}|${l.unit || ''}`;

/** Noms des lignes apparues ou dont la quantité a augmenté entre deux états de la liste. */
export function addedNames(before, after) {
  const previous = new Map(before.map((l) => [lineId(l), l.buyQty]));
  const names = [];
  for (const line of after) {
    const id = lineId(line);
    const old = previous.get(id);
    const isNew = !previous.has(id);
    const grew = !isNew && typeof line.buyQty === 'number' && typeof old === 'number' && line.buyQty > old;
    if ((isNew || grew) && !names.includes(line.name)) names.push(line.name);
  }
  return names;
}

/** Parmi les noms en attente, ceux encore présents dans la liste (un ajout annulé n'est pas annoncé). */
export function stillInList(names, list) {
  const present = new Set(list.map((l) => normText(canonicalName(l.name))));
  return names.filter((n) => present.has(normText(canonicalName(n))));
}

/**
 * File d'attente des ajouts. `send(names)` renvoie une promesse (rejetée = à réessayer),
 * `filter(names)` retire ce qui n'est plus dans la liste, `storage` = localStorage.
 */
export function createNotifier({
  send, filter = (n) => n, storage, delay = GROUP_DELAY_MS, now = () => Date.now(),
  setTimer = (fn, ms) => setTimeout(fn, ms), clearTimer = (t) => clearTimeout(t),
}) {
  let timer = null;

  function read() {
    try {
      const saved = JSON.parse(storage.getItem(PENDING_KEY));
      if (saved && Array.isArray(saved.names) && now() - saved.at < PENDING_MAX_AGE_MS) return saved;
    } catch { /* copie illisible : on repart de zéro */ }
    return { names: [], at: now() };
  }
  function write(names, at = now()) {
    try {
      if (names.length) storage.setItem(PENDING_KEY, JSON.stringify({ names, at }));
      else storage.removeItem(PENDING_KEY);
    } catch { /* stockage plein ou interdit : l'envoi immédiat reste possible */ }
  }
  const union = (a, b) => [...a, ...b.filter((n) => !a.includes(n))];

  function cancel() {
    if (timer !== null) clearTimer(timer);
    timer = null;
  }

  async function flush() {
    cancel();
    const pending = read();
    if (!pending.names.length) return;
    // Retiré avant l'envoi : si l'app est coupée pendant l'envoi, pas de doublon à la réouverture.
    write([]);
    const names = filter(pending.names);
    if (!names.length) return;
    try {
      await send(names);
    } catch (e) {
      write(union(names, read().names), pending.at);
      console.info('Notification non envoyée, nouvel essai plus tard', e);
    }
  }

  return {
    add(names) {
      if (!names.length) return;
      write(union(read().names, names));
      cancel();
      timer = setTimer(() => { flush(); }, delay);
    },
    flush,
    clear() { cancel(); write([]); },
  };
}
