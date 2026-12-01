/**
 * cooked-logic.js — v0.5.4 (popularité & statistiques)
 *
 * Journal des cuissons : une entrée par clic « 🍳 Cuisiné ».
 *   { id, kind: 'recipe' | 'idea', refId, cookedAt: ISO }
 * refId = id de la recette, ou id du gabarit (« tpl-soupe ») pour une idée vide-frigo.
 *
 * Tout ce qui est affiché (nombre de fois, dernière date, totaux par période, classements,
 * répartitions) se calcule ici à partir du journal. Logique pure, testable avec Node
 * (scripts/test-cooked.mjs). Dates : heure locale de l'appareil.
 */

export const PERIODS = [
  { id: 'week', label: 'Cette semaine' },
  { id: 'month', label: 'Ce mois-ci' },
  { id: 'last30', label: '30 derniers jours' },
  { id: 'year', label: 'Année en cours' },
  { id: 'last12', label: '12 derniers mois' },
  { id: 'all', label: 'Depuis toujours' },
  { id: 'custom', label: 'Période au choix' }
];
export const DEFAULT_PERIOD = 'month';
export const UNSPECIFIED = 'Non précisé';

const time = (e) => new Date(e.cookedAt).getTime();
const midnight = (y, m, d) => new Date(y, m, d);

/** Lit une date « AAAA-MM-JJ » (champ date) en heure locale ; null si vide ou invalide. */
function parseDay(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  return m ? midnight(+m[1], +m[2] - 1, +m[3]) : null;
}

/**
 * Bornes d'une période : { start, end } (Date ; start inclus, end exclu, null = sans borne),
 * ou null pour « depuis toujours ».
 *  - semaine : du lundi au dimanche ; mois et année : civils
 *  - 30 derniers jours : aujourd'hui et les 29 jours précédents
 *  - 12 derniers mois : du lendemain de la même date l'an dernier jusqu'à aujourd'hui
 *  - période au choix : du jour de début au jour de fin inclus (une borne peut manquer)
 */
export function periodRange(period, now = new Date(), custom = {}) {
  const y = now.getFullYear(), mo = now.getMonth(), d = now.getDate();
  const tomorrow = midnight(y, mo, d + 1);
  switch (period) {
    case 'week': {
      const fromMonday = (now.getDay() + 6) % 7; // lundi = 0
      return { start: midnight(y, mo, d - fromMonday), end: midnight(y, mo, d - fromMonday + 7) };
    }
    case 'month': return { start: midnight(y, mo, 1), end: midnight(y, mo + 1, 1) };
    case 'last30': return { start: midnight(y, mo, d - 29), end: tomorrow };
    case 'year': return { start: midnight(y, 0, 1), end: midnight(y + 1, 0, 1) };
    case 'last12': return { start: midnight(y - 1, mo, d + 1), end: tomorrow };
    case 'custom': {
      let start = parseDay(custom.start);
      let end = parseDay(custom.end);
      if (start && end && end < start) [start, end] = [end, start];
      if (end) end = midnight(end.getFullYear(), end.getMonth(), end.getDate() + 1);
      return { start, end };
    }
    default: return null; // 'all' et toute valeur inconnue
  }
}

/** Entrées du journal comprises dans la période (bornes de periodRange). */
export function inRange(log, range) {
  if (!range) return [...(log || [])];
  const s = range.start ? range.start.getTime() : -Infinity;
  const e = range.end ? range.end.getTime() : Infinity;
  return (log || []).filter((x) => { const t = time(x); return t >= s && t < e; });
}

/** { [refId]: { count, last } } pour un type ('recipe' ou 'idea'). last = ISO de la dernière cuisson. */
export function statsByRef(log, kind) {
  const map = {};
  for (const e of log || []) {
    if (e.kind !== kind) continue;
    const cur = map[e.refId] || (map[e.refId] = { count: 0, last: null });
    cur.count++;
    if (!cur.last || time(e) > new Date(cur.last).getTime()) cur.last = e.cookedAt;
  }
  return map;
}

/** Dernière entrée du journal pour un plat (celle que « Retirer la dernière cuisson » supprime). */
export function latestEntry(log, kind, refId) {
  let best = null;
  for (const e of log || []) {
    if (e.kind === kind && e.refId === refId && (!best || time(e) > time(best))) best = e;
  }
  return best;
}

/**
 * Classement : [{ refId, count, last }], le plus cuisiné d'abord ; à égalité, le plus récent.
 * `exists(refId)` écarte les plats supprimés (ils restent comptés dans le total).
 */
export function ranking(log, kind, exists = () => true) {
  return Object.entries(statsByRef(log, kind))
    .filter(([refId]) => exists(refId))
    .map(([refId, s]) => ({ refId, ...s }))
    .sort((a, b) => b.count - a.count || new Date(b.last) - new Date(a.last));
}

/** Nombre de recettes différentes cuisinées (recettes supprimées comprises). */
export function distinctRecipes(log) {
  return new Set((log || []).filter((e) => e.kind === 'recipe').map((e) => e.refId)).size;
}

/**
 * Répartition des recettes cuisinées par tag d'une catégorie (protéine, origine).
 * Une recette à plusieurs tags compte dans chacun ; sans tag de la catégorie ou supprimée :
 * « Non précisé ». Les idées vide-frigo sont exclues. Résultat : [{ label, count }], du plus
 * fréquent au moins fréquent, « Non précisé » à la fin.
 */
export function breakdown(log, recipeById, categoryTags) {
  const counts = {};
  for (const e of log || []) {
    if (e.kind !== 'recipe') continue;
    const tags = (recipeById(e.refId)?.tags || []).filter((t) => categoryTags.includes(t));
    for (const t of tags.length ? tags : [UNSPECIFIED]) counts[t] = (counts[t] || 0) + 1;
  }
  return Object.entries(counts)
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => (a.label === UNSPECIFIED) - (b.label === UNSPECIFIED) || b.count - a.count || a.label.localeCompare(b.label, 'fr'));
}

/** « 12/12 », ou « 12/12/2025 » si ce n'est pas l'année en cours. */
export function formatCookDate(iso, now = new Date()) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const p = (n) => String(n).padStart(2, '0');
  const base = `${p(d.getDate())}/${p(d.getMonth() + 1)}`;
  return d.getFullYear() === now.getFullYear() ? base : `${base}/${d.getFullYear()}`;
}

/* ------------------------------------------------------------------ plats oubliés (v0.5.5) */

/** Seuil (jours depuis la dernière cuisson) et nombre maximum de plats suggérés. */
export const FORGOTTEN_DAYS = 30;
export const FORGOTTEN_MAX = 5;

/** Jours calendaires (heure locale) entre la date ISO et aujourd'hui : 0 = aujourd'hui. */
export function daysSince(iso, now = new Date()) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return null;
  // Date.UTC sur les composantes locales : pas de décalage au passage à l'heure d'été.
  const a = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const b = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((b - a) / 86400000);
}

/**
 * Recettes pas cuisinées depuis longtemps : [{ refId, count, last, days }].
 * Cuisinées au moins une fois, dernière cuisson il y a `minDays` jours ou plus, encore présentes
 * (`exists`) et absentes de `exclude` (déjà dans la semaine). La plus ancienne d'abord ; à égalité
 * de jour, la plus cuisinée. Les idées vide-frigo ne sont pas concernées.
 */
export function forgottenRecipes(log, { now = new Date(), minDays = FORGOTTEN_DAYS, limit = FORGOTTEN_MAX, exists = () => true, exclude = [] } = {}) {
  const skip = new Set(exclude);
  return Object.entries(statsByRef(log, 'recipe'))
    .map(([refId, s]) => ({ refId, ...s, days: daysSince(s.last, now) }))
    .filter((x) => x.days != null && x.days >= minDays && !skip.has(x.refId) && exists(x.refId))
    .sort((a, b) => b.days - a.days || b.count - a.count || a.refId.localeCompare(b.refId))
    .slice(0, limit);
}
