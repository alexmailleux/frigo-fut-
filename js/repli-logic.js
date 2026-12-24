/**
 * repli-logic.js — rayons repliés dans les Courses et le Frigo.
 * Logique pure, testable avec Node (scripts/test-repli.mjs).
 * On mémorise les rayons repliés (pas les ouverts) : un rayon jamais touché est ouvert.
 */
const names = (raw) => [...new Set(Array.isArray(raw) ? raw.filter((n) => typeof n === 'string') : [])];

/** Choix mémorisés sur l'appareil : tout ce qui est absent ou abîmé revient au défaut. */
export function cleanFoldPrefs(raw) {
  return { courses: names(raw?.courses), frigo: names(raw?.frigo) };
}

export function toggleFolded(folded, name) {
  return folded.includes(name) ? folded.filter((n) => n !== name) : [...folded, name];
}

/** Pendant une recherche, tous les rayons restent ouverts pour montrer les résultats. */
export function isRayonOpen(folded, name, query) {
  return Boolean(query.trim()) || !folded.includes(name);
}

/**
 * Les titres collés s'empilent sous la barre du haut : nombre de rayons repliés placés avant celui
 * d'indice `index`, donc de lignes déjà prises au-dessus de lui.
 */
export function foldedAbove(folded, rayons, index, query) {
  return rayons.slice(0, index).filter((name) => !isRayonOpen(folded, name, query)).length;
}
