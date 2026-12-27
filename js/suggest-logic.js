/**
 * suggest-logic.js — v0.8 : saison d'une recette et suggestions de la semaine.
 * Logique pure, testable avec Node (scripts/test-suggest.mjs). Les recettes reçues sont
 * normalisées (recipe-lines.js).
 */
import { SEASON } from './season-data.js';
import { canonicalName, recipeIngredientCanons } from './ingredients-ref.js';
import { aggregateRecipeLines, isBasicLine } from './recipe-lines.js';
import { packFor, stockKey } from './units-logic.js';
import { daysSince } from './cooked-logic.js';

export const PAGE_SIZE = 5;

/* Poids du classement. Saison et Frigo à égalité (choix d'Alex, 24/12/2026). */
const SEASON_POINTS = 40;
const NO_PRODUCE_SHARE = 0.4;   // recette sans produit « de saison ou pas » : au milieu, un peu en dessous
const STOCK_POINTS = 40;
const STOCK_FULL = 3;           // à partir de 3 articles utilisés, le maximum est atteint
const FAVORITE_POINTS = 15;
const FORGOTTEN_POINTS = 10;
const ROTATION_POINTS = 12;     // change chaque semaine ; moins qu'un favori, pour ne pas l'effacer
const SAME_PROTEIN_MALUS = 12;
const SAME_ORIGIN_MALUS = 6;

const COOKED_RECENTLY_DAYS = 14;
const FORGOTTEN_DAYS = 30;
const MAIN_TAGS = ['Plat principal', 'Soupe'];

// Une ligne en conserve, surgelée ou en concentré ne dit rien de la saison.
const PRESERVED = /surgel|conserve|en bo[iî]te|concass|concentr/i;
// Présents dans presque tous les frigos : les « utiliser » ne départage rien.
const ALWAYS_THERE = new Set(['Oignon', 'Ail', 'Échalote']);
// Un reste de paquet sec ou de pot de moutarde se garde : rien à finir.
const KEEPS_LONG = new Set(['Moutarde']);
const MIN_LEFTOVER = 0.25;      // part du conditionnement en dessous de laquelle on n'en parle pas

/** Noms du référentiel présents dans les lignes d'une recette. */
function namesOf(recipe, { skipPreserved = false } = {}) {
  const names = new Set();
  for (const ing of recipe.ingredients || []) {
    const label = ing.label || ing.name;
    if (skipPreserved && PRESERVED.test(label)) continue;
    for (const n of recipeIngredientCanons(label)) names.add(n);
  }
  return names;
}

/** Produits d'une recette qui ont une saison. */
const seasonalProduce = (recipe) => [...namesOf(recipe, { skipPreserved: true })].filter((n) => SEASON[n]);
const inSeasonNow = (name, month) => SEASON[name][month] !== '.';

/**
 * Saison d'une recette pour un mois (0 = janvier) : { total, inSeason, share, isSeasonal }.
 * `isSeasonal` (marque 🌿) : au moins un produit compté et tous de saison.
 */
export function seasonInfo(recipe, month) {
  const counted = seasonalProduce(recipe);
  const inSeason = counted.filter((n) => inSeasonNow(n, month)).length;
  const total = counted.length;
  return { total, inSeason, share: total ? inSeason / total : null, isSeasonal: total > 0 && inSeason === total };
}

/* ------------------------------------------------------------------ saisons d'une recette */
export const SEASONS = [
  { key: 'printemps', label: 'Printemps', emoji: '🌸', months: [2, 3, 4] },
  { key: 'ete', label: 'Été', emoji: '☀️', months: [5, 6, 7] },
  { key: 'automne', label: 'Automne', emoji: '🍂', months: [8, 9, 10] },
  { key: 'hiver', label: 'Hiver', emoji: '❄️', months: [11, 0, 1] },
];
/** Choix du filtre « Saison » de l'onglet Recettes. */
export const SEASON_FILTERS = [
  { key: 'now', label: 'De saison', emoji: '🌿' },
  ...SEASONS,
  { key: 'annee', label: 'Toute l’année', emoji: '📅' },
];

/**
 * Saisons d'une recette, calculées à partir de ses fruits et légumes : { keys, allYear, label }.
 * Une saison compte si, au moins 2 de ses 3 mois, tous les produits comptés sont de saison ; si
 * aucune n'y arrive, un seul mois commun suffit (asperges et petits pois : printemps et été).
 * `allYear` : aucun produit saisonnier, ou les quatre saisons. Produits jamais de saison en même
 * temps (la recette mélange vraiment les saisons) : ni saison ni « toute l'année » (label vide).
 */
export function recipeSeasons(recipe) {
  const counted = seasonalProduce(recipe);
  const atLeast = (n) => SEASONS.filter((s) =>
    s.months.filter((m) => counted.every((name) => inSeasonNow(name, m))).length >= n);
  const solid = counted.length ? atLeast(2) : SEASONS;
  const matches = solid.length ? solid : atLeast(1);
  const allYear = matches.length === SEASONS.length;
  const keys = allYear ? [] : matches.map((s) => s.key);
  const label = allYear ? 'Toute l’année' : matches.map((s) => s.label).join(' · ');
  return { keys, allYear, label };
}

/** La recette passe-t-elle le filtre ? `now` : la marque 🌿 du mois en cours (seasonInfo). */
export function matchesSeasonFilter(filter, seasons, now) {
  if (!filter) return true;
  if (filter === 'now') return !!now?.isSeasonal;
  if (filter === 'annee') return !!seasons?.allYear;
  return !!seasons?.keys.includes(filter);
}

/** Semaine ISO (lundi à dimanche), « 2026-S52 » : la liste proposée change avec elle. */
export function weekKey(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7)); // jeudi de la même semaine
  const year = d.getUTCFullYear();
  const week = Math.ceil(((d - Date.UTC(year, 0, 1)) / 86400000 + 1) / 7);
  return `${year}-S${String(week).padStart(2, '0')}`;
}

/** Nombre stable entre 0 et 1 pour un texte (FNV-1a) : identique sur tous les appareils. */
function hash01(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/** Ingrédients dont la semaine choisie laissera un paquet entamé. */
function weekLeftovers(week, fridge) {
  const stock = {};
  for (const item of fridge) {
    const key = stockKey(item.name, item.unit);
    stock[key] = (stock[key] || 0) + Number(item.qty || 0);
  }
  const names = new Set();
  for (const need of aggregateRecipeLines(week)) {
    if (need.isStaple || need.isAuGout || KEEPS_LONG.has(need.name)) continue;
    const toBuy = need.totalQty - (stock[need.key] || 0);
    const pack = toBuy > 0 ? packFor(need.name, need.unit, toBuy) : null;
    if (!pack || pack.label === 'paquet') continue;
    if (pack.total - toBuy >= MIN_LEFTOVER * pack.size) names.add(canonicalName(need.name));
  }
  return names;
}

const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;

/**
 * Recettes proposables, dans l'ordre : les 5 premières sont celles à afficher. La variété
 * (protéine, origine) tient compte des recettes déjà dans la semaine. `seen` = recettes déjà
 * montrées (« Autres idées ») ; quand tout a été montré, on recommence.
 *
 * @returns [{ id, reasons: string[], season, score }]
 */
export function rankSuggestions({
  recipes, now = new Date(), week = [], fridge = [], favorites = [], cookStats = {}, hidden = [],
  proteinTags = [], originTags = [], seen = []
}) {
  const month = now.getMonth();
  const rotation = weekKey(now);
  const excluded = new Set([...hidden, ...week.map((s) => s.recipe.id)]);
  const favs = new Set(favorites);
  const inFridge = new Set(fridge
    .filter((i) => Number(i.qty) > 0 && !isBasicLine(i.name, i.unit))
    .map((i) => canonicalName(i.name))
    .filter((n) => !ALWAYS_THERE.has(n)));
  const leftovers = weekLeftovers(week, fridge);

  const scored = [];
  for (const recipe of recipes) {
    const tags = recipe.tags || [];
    if (excluded.has(recipe.id) || !tags.some((t) => MAIN_TAGS.includes(t))) continue;
    const last = cookStats[recipe.id]?.last;
    const days = last ? daysSince(last, now) : null;
    if (days !== null && days < COOKED_RECENTLY_DAYS) continue;

    const season = seasonInfo(recipe, month);
    const names = namesOf(recipe);
    // Ce qui sert à finir un paquet n'est pas compté une seconde fois comme article du Frigo.
    const finishes = [...names].filter((n) => leftovers.has(n)).sort();
    const uses = [...names].filter((n) => inFridge.has(n) && !leftovers.has(n)).length;

    // Un produit hors saison déjà au Frigo ne pénalise pas : mieux vaut le finir.
    const judged = seasonalProduce(recipe).filter((n) => inSeasonNow(n, month) || !inFridge.has(n));
    const share = judged.length ? judged.filter((n) => inSeasonNow(n, month)).length / judged.length : NO_PRODUCE_SHARE;

    let score = share * SEASON_POINTS;
    score += Math.min(1, (uses + finishes.length) / STOCK_FULL) * STOCK_POINTS;
    if (favs.has(recipe.id)) score += FAVORITE_POINTS;
    const forgotten = days !== null && days >= FORGOTTEN_DAYS;
    if (forgotten) score += FORGOTTEN_POINTS;
    score += hash01(`${rotation}|${recipe.id}`) * ROTATION_POINTS;

    const reasons = [];
    if (season.isSeasonal) reasons.push('🌿 de saison');
    if (uses) reasons.push(`🧊 utilise ${plural(uses, 'article')} du Frigo`);
    if (finishes.length) reasons.push(`♻️ finit : ${finishes.join(', ')}`);
    if (favs.has(recipe.id)) reasons.push('❤️ favori');
    if (forgotten) reasons.push(`🕰️ pas cuisiné depuis ${days} jours`);

    scored.push({
      id: recipe.id, score, reasons, season,
      proteins: tags.filter((t) => proteinTags.includes(t)),
      origins: tags.filter((t) => originTags.includes(t))
    });
  }

  const shown = new Set(seen);
  const fresh = scored.filter((r) => !shown.has(r.id));
  return diversify(fresh.length ? fresh : scored, week.map((s) => s.recipe.tags || []), proteinTags, originTags)
    .map(({ id, reasons, season, score }) => ({ id, reasons, season, score }));
}

/** Compose les pages une à une : à chaque place, la meilleure recette après malus de ressemblance. */
function diversify(scored, weekTags, proteinTags, originTags) {
  const remaining = [...scored].sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  const out = [];
  let seen;
  const see = (proteins, origins) => {
    for (const p of proteins) seen.proteins[p] = (seen.proteins[p] || 0) + 1;
    for (const o of origins) seen.origins[o] = (seen.origins[o] || 0) + 1;
  };
  const value = (r) => r.score
    - SAME_PROTEIN_MALUS * r.proteins.reduce((n, p) => n + (seen.proteins[p] || 0), 0)
    - SAME_ORIGIN_MALUS * r.origins.reduce((n, o) => n + (seen.origins[o] || 0), 0);

  while (remaining.length) {
    if (out.length % PAGE_SIZE === 0) {
      seen = { proteins: {}, origins: {} };
      for (const tags of weekTags) see(tags.filter((t) => proteinTags.includes(t)), tags.filter((t) => originTags.includes(t)));
    }
    let best = 0;
    for (let i = 1; i < remaining.length; i++) if (value(remaining[i]) > value(remaining[best])) best = i;
    const [pick] = remaining.splice(best, 1);
    see(pick.proteins, pick.origins);
    out.push(pick);
  }
  return out;
}

/**
 * Les `size` recettes à afficher, sans bousculer la liste : chaque id de `pinned` encore
 * proposable garde sa place, et une recette partie est remplacée au même endroit par la
 * mieux classée qui n'est pas déjà affichée. `pinned` vide = simple début du classement.
 */
export function fillSlots(pinned, ranked, size = PAGE_SIZE) {
  const byId = new Map(ranked.map((r) => [r.id, r]));
  const kept = new Set(pinned);
  const spare = ranked.filter((r) => !kept.has(r.id));
  const out = [];
  for (let i = 0; i < size; i++) {
    const next = byId.get(pinned[i]) || spare.shift();
    if (next) out.push(next);
  }
  return out;
}
