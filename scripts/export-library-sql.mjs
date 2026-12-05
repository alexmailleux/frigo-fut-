// v0.6 : génère le SQL d'import de la bibliothèque (js/recipes-data.js → table library_recipes).
// Usage : node scripts/export-library-sql.mjs [import|check] > fichier.sql
// - import : insère les recettes absentes (ne remplace jamais une recette déjà en base)
// - check  : compte les recettes dont le contenu en base est identique au fichier
import { RECIPES } from '../js/recipes-data.js';

const mode = process.argv[2] || 'import';
const rows = RECIPES.map(r => ({
  id: r.id, number: r.number ?? null, title: r.title, subtitle: r.subtitle ?? null,
  base_servings: r.baseServings, prep_minutes: r.prepMinutes ?? null,
  difficulty: r.difficulty ?? 'Facile', kcal: r.kcal ?? null, tags: r.tags || [],
  emoji: r.emoji ?? '🍽️', source: r.source ?? null, source_url: r.url ?? null,
  ingredients: r.ingredients || [], steps: r.steps || [], review_notes: r._aRevoir || [],
}));
const json = JSON.stringify(rows);
if (json.includes('$lib$')) throw new Error('Délimiteur $lib$ présent dans les données');
const src = `jsonb_array_elements($lib$${json}$lib$::jsonb) e`;

if (mode === 'import') {
  console.log(`-- v0.6 : import des ${rows.length} recettes de js/recipes-data.js (généré)
insert into library_recipes (id, number, title, subtitle, base_servings, prep_minutes, difficulty,
  kcal, tags, emoji, source, source_url, ingredients, steps, review_notes)
select e->>'id', (e->>'number')::int, e->>'title', e->>'subtitle', (e->>'base_servings')::int,
  (e->>'prep_minutes')::int, e->>'difficulty', (e->>'kcal')::int,
  array(select jsonb_array_elements_text(e->'tags')), e->>'emoji', e->>'source', e->>'source_url',
  e->'ingredients', e->'steps', array(select jsonb_array_elements_text(e->'review_notes'))
from ${src}
on conflict (id) do nothing;`);
} else {
  console.log(`select count(*) filter (where l.id is not null and l.title = e->>'title'
    and l.base_servings = (e->>'base_servings')::int and l.ingredients = e->'ingredients'
    and l.steps = e->'steps' and to_jsonb(l.tags) = e->'tags' and to_jsonb(l.review_notes) = e->'review_notes'
    and l.subtitle is not distinct from e->>'subtitle' and l.kcal is not distinct from (e->>'kcal')::int
    and l.prep_minutes is not distinct from (e->>'prep_minutes')::int
    and l.difficulty is not distinct from e->>'difficulty' and l.emoji is not distinct from e->>'emoji'
    and l.source_url is not distinct from e->>'source_url' and l.number is not distinct from (e->>'number')::int) as identiques,
  count(*) as dans_le_fichier, (select count(*) from library_recipes) as en_base
from ${src} left join library_recipes l on l.id = e->>'id';`);
}
