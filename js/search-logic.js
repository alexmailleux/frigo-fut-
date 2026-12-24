/**
 * search-logic.js — recherche d'un ingrédient dans les Courses et le Frigo.
 * Logique pure, testable avec Node (scripts/test-search.mjs).
 * D'abord le début des mots (« cour » -> Courgette) ; si rien, le référentiel corrige les fautes
 * et les autres noms d'un ingrédient.
 */
import { normText, resolveIngredient, canonicalName } from './ingredients-ref.js';

const words = (s) => normText(s).split(' ').filter(Boolean);
// « carottes » doit trouver « Carotte » : le pluriel tapé est toléré.
const startsLike = (word, typed) =>
  word.startsWith(typed) || (typed.length > 3 && /[sx]$/.test(typed) && word.startsWith(typed.slice(0, -1)));

function matcher(names, query) {
  const typed = words(query);
  const direct = new Set(names.filter((n) => {
    const own = words(n);
    return typed.every((t) => own.some((w) => startsLike(w, t)));
  }));
  const r = resolveIngredient(query);
  // Un nom exact (ou un autre nom connu) complète toujours ; une correction, seulement à défaut.
  const referential = r.status === 'exact' ? [r.ingredient]
    : direct.size ? []
    : r.ingredient ? [r.ingredient]
    : r.suggestions || [];
  const wanted = new Set(referential);
  return (name) => direct.has(name) || wanted.has(canonicalName(name));
}

/** Les rayons réduits aux articles trouvés ; les rayons vides disparaissent. */
export function searchGroups(groups, query) {
  if (!words(query).length) return groups;
  const match = matcher(groups.flatMap((g) => g.items.map((i) => i.name)), query);
  return groups
    .map((g) => ({ ...g, items: g.items.filter((i) => match(i.name)) }))
    .filter((g) => g.items.length);
}

/** Basiques cherchés mais absents de l'onglet : ils sont rangés dans les Indispensables. */
export function missingBasics(staples, shownGroups, query) {
  if (!words(query).length) return [];
  const shown = new Set(shownGroups.flatMap((g) => g.items.map((i) => canonicalName(i.name))));
  const names = [...new Set(staples.map((s) => s.name))];
  const match = matcher(names, query);
  return names.filter((n) => match(n) && !shown.has(canonicalName(n)));
}
