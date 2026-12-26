/**
 * v0.6 — Bibliothèque de recettes dans Supabase (table `library_recipes`).
 *
 * Logique pure (testable sans navigateur) :
 *  - conversion d'une ligne de la base vers le format des recettes de l'app ;
 *  - copie locale (localStorage) pour l'usage hors ligne ;
 *  - décision de rechargement : seulement si la date de dernière modification a changé.
 *
 * Décisions d'Alex (05/12/2026) : pas de roue de secours (js/recipes-data.js n'est plus lu par
 * l'app) ; vérification de la date à chaque ouverture ; modification depuis l'app par le foyer.
 */

const LIBRARY_CACHE_KEY = "repas_library_cache";
const LIBRARY_CACHE_FORMAT = 2; // 2 : bienfaits

// Ligne de la base → recette au format de l'app (mêmes champs que l'ancien recipes-data.js).
function mapLibraryRow(row) {
  return {
    number: row.number ?? null,
    id: row.id,
    title: row.title,
    subtitle: row.subtitle || "",
    baseServings: row.base_servings,
    prepMinutes: row.prep_minutes ?? null,
    difficulty: row.difficulty || "Facile",
    kcal: row.kcal ?? null,
    tags: row.tags || [],
    emoji: row.emoji || "🍽️",
    source: row.source || null,
    url: row.source_url || null,
    ingredients: row.ingredients || [],
    steps: row.steps || [],
    // Notes « à revoir » laissées à la génération de la bibliothèque (servent aux lots R).
    ...(row.review_notes && row.review_notes.length ? { _aRevoir: row.review_notes } : {}),
    // Rubrique « Bienfaits » : la base ne donne que des clés, les textes sont dans benefits-data.js.
    ...(row.bienfaits && row.bienfaits.length ? { benefits: row.bienfaits } : {}),
  };
}

// Ordre d'affichage « Par défaut » : celui de l'ancienne bibliothèque (numéro), puis le titre.
function sortLibrary(recipes) {
  return [...recipes].sort((a, b) => {
    const na = a.number ?? Infinity, nb = b.number ?? Infinity;
    if (na !== nb) return na - nb;
    return String(a.title).localeCompare(String(b.title), "fr");
  });
}

function readLibraryCache(storage) {
  try {
    const raw = storage && storage.getItem(LIBRARY_CACHE_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw);
    if (!c || c.format !== LIBRARY_CACHE_FORMAT || !Array.isArray(c.recipes) || !c.recipes.length) return null;
    return { stamp: c.stamp || null, recipes: c.recipes };
  } catch (e) {
    return null;
  }
}

// Stockage plein ou refusé : l'app fonctionne, la copie n'est simplement pas gardée.
function writeLibraryCache(storage, stamp, recipes) {
  try {
    storage.setItem(LIBRARY_CACHE_KEY, JSON.stringify({ format: LIBRARY_CACHE_FORMAT, stamp, recipes }));
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Met la bibliothèque à jour.
 * @param {object} p
 * @param {{stamp, recipes}|null} p.cached  copie locale actuelle
 * @param {() => Promise<string|null>} p.fetchStamp  date de dernière modification en base
 * @param {() => Promise<object[]|null>} p.fetchAll  toutes les recettes (déjà converties)
 * @returns {Promise<{recipes, stamp, status}>}
 *   status : "fresh" (rechargée), "cache" (copie à jour), "offline" (copie, base injoignable),
 *            "unavailable" (ni copie ni base)
 */
async function refreshLibrary({ cached, fetchStamp, fetchAll }) {
  let stamp = null;
  try {
    stamp = await fetchStamp();
  } catch (e) {
    return cached ? { ...cached, status: "offline" } : { recipes: [], stamp: null, status: "unavailable" };
  }
  if (cached && stamp && cached.stamp === stamp) return { ...cached, status: "cache" };
  try {
    const all = await fetchAll();
    if (Array.isArray(all) && all.length) return { recipes: sortLibrary(all), stamp, status: "fresh" };
  } catch (e) { /* traité ci-dessous */ }
  return cached ? { ...cached, status: "offline" } : { recipes: [], stamp: null, status: "unavailable" };
}

/**
 * Correctif du 07/12/2026 : sépare la semaine en recettes affichables et recettes masquées
 * (absentes de la bibliothèque en mémoire). Ne supprime rien : une copie périmée de la
 * bibliothèque ne doit jamais faire perdre de recette à la semaine du foyer.
 */
function splitWeekSelections(selections, recipeExists) {
  const visible = [], hidden = [];
  for (const sel of selections) (recipeExists(sel.recipeId) ? visible : hidden).push(sel);
  return { visible, hidden };
}

// Au plus une vérification de la bibliothèque par intervalle (1 minute par défaut).
function shouldRecheckLibrary(lastCheckMs, nowMs, minGapMs = 60000) {
  return lastCheckMs == null || nowMs - lastCheckMs >= minGapMs;
}

/**
 * Compare la bibliothèque en mémoire avec la base (une petite requête sur la date) et ne la
 * recharge que si elle a changé. Base injoignable ou rechargement raté : la copie en mémoire
 * est gardée, rien ne change.
 * @param {object} p
 * @param {{stamp, recipes}|null} p.current  bibliothèque actuellement en mémoire
 * @returns {Promise<{changed: boolean, status: string, recipes?, stamp?}>}
 */
async function recheckLibrary({ current, fetchStamp, fetchAll }) {
  const cached = current && current.recipes && current.recipes.length ? current : null;
  const res = await refreshLibrary({ cached, fetchStamp, fetchAll });
  if (res.status === "fresh") return { changed: true, status: "fresh", recipes: res.recipes, stamp: res.stamp };
  return { changed: false, status: res.status };
}

// Remplace une recette modifiée dans la liste (après une modification depuis l'app).
function replaceLibraryRecipe(recipes, updated) {
  return recipes.map(r => (r.id === updated.id ? updated : r));
}

export {
  LIBRARY_CACHE_KEY, mapLibraryRow, sortLibrary, readLibraryCache, writeLibraryCache,
  refreshLibrary, replaceLibraryRecipe, splitWeekSelections, shouldRecheckLibrary, recheckLibrary,
};
