/**
 * tri-logic.js — v0.5.3 (étape 3)
 * Tris de l'interface. Logique pure, testable avec Node (scripts/test-tris.mjs).
 */
const RECIPE_CRITERIA = ['name', 'duration', 'difficulty', 'popularity', 'lastCooked', 'season'];
const DIFFICULTY_RANK = { 'Facile': 0, 'Moyen': 1, 'Avancé': 2 };

const byText = (a, b) => String(a).localeCompare(String(b), 'fr');
const direction = (dir) => (dir === 'desc' ? 'desc' : 'asc');

/** Choix mémorisés sur l'appareil : tout ce qui est absent ou abîmé revient au défaut. */
export function cleanSortPrefs(raw) {
  const recipes = raw?.recipes;
  return {
    recipes: {
      by: RECIPE_CRITERIA.includes(recipes?.by) ? recipes.by : null,
      dir: direction(recipes?.dir)
    },
    courses: direction(raw?.courses),
    frigo: direction(raw?.frigo)
  };
}

// « Autres » est le rayon fourre-tout : toujours en dernier (décision d'Alex, 29/11/2026).
const LAST_AISLE = 'Autres';

/**
 * Courses et Frigo : rayons toujours par ordre alphabétique croissant ; `dir` ne trie que les
 * articles à l'intérieur de chaque rayon. Renvoie des copies.
 */
export function sortGroups(groups, dir) {
  const sign = dir === 'desc' ? -1 : 1;
  return [...groups]
    .sort((a, b) => (a.name === LAST_AISLE) - (b.name === LAST_AISLE) || byText(a.name, b.name))
    .map((g) => ({ ...g, items: [...g.items].sort((a, b) => sign * byText(a.name, b.name)) }));
}

/**
 * `list` est dans l'ordre de la bibliothèque : c'est le tri « Par défaut ».
 * Priorités : favoris, puis (filtre Frigo) nombre d'ingrédients du Frigo, puis le tri choisi.
 * Le sens ne s'applique qu'au tri choisi. À égalité de durée ou de difficulté : nom A→Z.
 * v0.5.4 — `cookStats` = { [recipeId]: { count, last } } (cooked-logic.js) :
 *  - 'popularity' : sens « ↑ » = les plus cuisinées d'abord ; à égalité, nom A→Z
 *  - 'lastCooked' : sens « ↑ » = cuisinées il y a le plus longtemps d'abord ; jamais cuisinées
 *    à la fin dans les deux sens ; à égalité, nom A→Z
 * v0.8 — `seasonShares` = { [recipeId]: part de saison 0…1, ou null sans produit de saison } :
 *  - 'season' : sens « ↑ » = les plus de saison d'abord ; sans produit au milieu ; à égalité, nom A→Z
 */
export function sortRecipes(list, { by = null, dir = 'asc', fridgeCounts = null, favorites = [], cookStats = {}, seasonShares = {} } = {}) {
  const sign = dir === 'desc' ? -1 : 1;
  const title = (a, b) => byText(a.title, b.title);
  let compare = null;
  if (by === 'name') compare = (a, b) => sign * title(a, b);
  else if (by === 'duration') {
    compare = (a, b) => {
      const x = Number(a.prepMinutes) || 0, y = Number(b.prepMinutes) || 0;
      if (!x || !y) return (!x - !y) || title(a, b); // durée inconnue : à la fin dans les deux sens
      return sign * (x - y) || title(a, b);
    };
  } else if (by === 'difficulty') {
    const rank = (r) => DIFFICULTY_RANK[r.difficulty] ?? 1;
    compare = (a, b) => sign * (rank(a) - rank(b)) || title(a, b);
  } else if (by === 'popularity') {
    const n = (r) => cookStats?.[r.id]?.count || 0;
    compare = (a, b) => sign * (n(b) - n(a)) || title(a, b);
  } else if (by === 'lastCooked') {
    const last = (r) => { const iso = cookStats?.[r.id]?.last; return iso ? new Date(iso).getTime() : 0; };
    compare = (a, b) => {
      const x = last(a), y = last(b);
      if (!x || !y) return (!x - !y) || title(a, b); // jamais cuisinées : à la fin dans les deux sens
      return sign * (x - y) || title(a, b);
    };
  } else if (by === 'season') {
    const share = (r) => seasonShares[r.id] ?? 0.5;
    compare = (a, b) => sign * (share(b) - share(a)) || title(a, b);
  }

  let out = [...list];
  if (compare) out.sort(compare);
  else if (sign < 0) out.reverse();
  // Array.sort est stable : chaque tri suivant garde l'ordre du précédent à égalité.
  if (fridgeCounts) out.sort((a, b) => (fridgeCounts[b.id] || 0) - (fridgeCounts[a.id] || 0));
  const favs = new Set(favorites);
  if (favs.size) out.sort((a, b) => favs.has(b.id) - favs.has(a.id));
  return out;
}
