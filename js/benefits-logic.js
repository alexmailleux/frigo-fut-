/**
 * benefits-logic.js — rubrique « Bienfaits » : ce que la fiche recette affiche.
 * Logique pure, testable avec Node (scripts/test-benefits.mjs).
 */
import { BENEFITS, BENEFIT_LEVELS } from './benefits-data.js';
import { canonicalName } from './ingredients-ref.js';

const PLANT_IN_DISH = 'Cet usage concerne la plante en tisane ou en préparation médicinale : rien ne le montre pour un plat.';

function figure(entry) {
  if (entry.p) {
    const source = entry.i ? ` Principale source : ${entry.i}.` : '';
    return `Environ ${entry.p} % de l’apport de référence par portion.${source}`;
  }
  if (entry.g) return `Environ ${entry.g} g de fibres par portion.`;
  return '';
}

/**
 * @param {object} recipe  la recette telle qu'elle sera cuisinée (remplacements déjà appliqués),
 *                         avec `benefits` tel qu'il est en base
 * @returns {Array<{key, level, levelLabel, title, text, figure, caution, note, source}>}
 *   Un bienfait dont l'ingrédient a été retiré ou remplacé n'est pas affiché. Une clé inconnue
 *   (lot plus récent que l'app) est ignorée.
 */
export function benefitsFor(recipe) {
  if (!recipe?.benefits?.length) return [];
  const present = new Set((recipe.ingredients || []).map((i) => canonicalName(i.name)));
  const has = (name) => present.has(canonicalName(name));
  const isDrink = (recipe.tags || []).includes('Boisson');
  return recipe.benefits.flatMap((entry) => {
    const info = BENEFITS[entry?.k];
    if (!info) return [];
    if (entry.i && !has(entry.i)) return [];
    if (info.ingredients && !info.ingredients.some(has)) return [];
    return [{
      key: entry.k,
      level: info.level,
      levelLabel: BENEFIT_LEVELS[info.level],
      title: info.title,
      text: info.text,
      figure: figure(entry),
      caution: info.caution || '',
      note: info.level === 'tradition' && !isDrink ? PLANT_IN_DISH : '',
      source: info.source,
    }];
  });
}
