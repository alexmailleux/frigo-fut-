/**
 * backup-logic.js — v0.5.5 (sauvegarde téléchargeable)
 *
 * Deux fichiers, créés dans le navigateur (rien n'est envoyé ailleurs) :
 *  - sauvegarde complète (.json) : toutes les données du foyer, format versionné ;
 *  - recettes du foyer (.txt) : recettes ajoutées ou modifiées, en texte lisible.
 * Ni e-mail, ni code d'invitation, ni mot de passe. Pas de restauration pour l'instant.
 * Logique pure, testable avec Node (scripts/test-backup.mjs).
 */
import { formatQty } from './utils.js';

export const BACKUP_FORMAT = 1;

/** Rubriques de la sauvegarde, dans l'ordre du fichier, avec leur valeur vide. */
const EMPTY = {
  customRecipes: () => [],
  recipeOverrides: () => ({}),
  favorites: () => [],
  weekSelections: () => [],
  weekIdeas: () => [],
  listOverrides: () => ({ removed: [], manual: [] }),
  fridgeItems: () => ({}),
  quantityOverrides: () => ({}),
  customIngredients: () => [],
  cookedLog: () => [],
  householdSettings: () => ({ defaultServings: null }),
  hiddenSuggestions: () => [] // v0.8 : recettes « Ne plus proposer »
};
export const BACKUP_SECTIONS = Object.keys(EMPTY);

function countOf(section, value) {
  if (section === 'listOverrides') return (value.removed || []).length + (value.manual || []).length;
  if (section === 'householdSettings') return Object.values(value).filter((v) => v !== null && v !== undefined).length;
  return Array.isArray(value) ? value.length : Object.keys(value).length;
}

/** Objet de la sauvegarde complète. `data` : rubriques de BACKUP_SECTIONS (les autres clés sont ignorées). */
export function buildBackup({ data = {}, mode = 'local', familyName = null, now = new Date() } = {}) {
  const out = {};
  const counts = {};
  for (const section of BACKUP_SECTIONS) {
    const raw = data[section] ?? EMPTY[section]();
    out[section] = JSON.parse(JSON.stringify(raw)); // copie indépendante de l'état de l'app
    counts[section] = countOf(section, out[section]);
  }
  return {
    app: 'Frigo Futé',
    format: BACKUP_FORMAT,
    exportedAt: now.toISOString(),
    mode,
    familyName: familyName || null,
    counts,
    data: out
  };
}

const pad = (n) => String(n).padStart(2, '0');
const isoDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** « frigo-fute-sauvegarde-2026-12-01.json » ou « frigo-fute-recettes-2026-12-01.txt » (jour local). */
export function backupFileName(kind, now = new Date()) {
  if (kind === 'sql') return `frigo-fute-bibliotheque-${isoDay(now)}.sql`;
  return kind === 'txt' ? `frigo-fute-recettes-${isoDay(now)}.txt` : `frigo-fute-sauvegarde-${isoDay(now)}.json`;
}

/**
 * v0.6 — Sauvegarde restaurable de toute la bibliothèque (table library_recipes), demandée par Alex.
 * Le fichier .sql se colle dans l'éditeur SQL de Supabase : chaque recette du fichier reprend
 * exactement son contenu sauvegardé (ajoutée si elle manque). Les recettes absentes du fichier
 * ne sont ni modifiées ni supprimées.
 */
export function librarySqlBackup(recipes, now = new Date()) {
  const rows = (recipes || []).map((r) => ({
    id: r.id, number: r.number ?? null, title: r.title, subtitle: r.subtitle ?? null,
    base_servings: r.baseServings, prep_minutes: r.prepMinutes ?? null, difficulty: r.difficulty ?? null,
    kcal: r.kcal ?? null, tags: r.tags || [], emoji: r.emoji ?? null, source: r.source ?? null,
    source_url: r.url ?? null, ingredients: r.ingredients || [], steps: r.steps || [],
    review_notes: r._aRevoir || [], bienfaits: r.benefits || [],
  }));
  const json = JSON.stringify(rows);
  let tag = 'frigo';
  while (json.includes(`$${tag}$`)) tag += 'x';
  return `-- Frigo Futé — sauvegarde de la bibliothèque de recettes (${rows.length} recettes)
-- Créée le ${isoDay(now)}. Pour restaurer : coller ce fichier dans l'éditeur SQL de Supabase.
-- Chaque recette du fichier reprend son contenu sauvegardé ; les autres recettes ne sont pas touchées.
insert into library_recipes (id, number, title, subtitle, base_servings, prep_minutes, difficulty,
  kcal, tags, emoji, source, source_url, ingredients, steps, review_notes, bienfaits)
select e->>'id', (e->>'number')::int, e->>'title', e->>'subtitle', (e->>'base_servings')::int,
  (e->>'prep_minutes')::int, e->>'difficulty', (e->>'kcal')::int,
  array(select jsonb_array_elements_text(e->'tags')), e->>'emoji', e->>'source', e->>'source_url',
  e->'ingredients', e->'steps', array(select jsonb_array_elements_text(e->'review_notes')), e->'bienfaits'
from jsonb_array_elements($${tag}$${json}$${tag}$::jsonb) e
on conflict (id) do update set
  number = excluded.number, title = excluded.title, subtitle = excluded.subtitle,
  base_servings = excluded.base_servings, prep_minutes = excluded.prep_minutes,
  difficulty = excluded.difficulty, kcal = excluded.kcal, tags = excluded.tags, emoji = excluded.emoji,
  source = excluded.source, source_url = excluded.source_url, ingredients = excluded.ingredients,
  steps = excluded.steps, review_notes = excluded.review_notes, bienfaits = excluded.bienfaits;
`;
}

/** Recettes ajoutées par le foyer ou recettes de la bibliothèque modifiées, par titre. */
export function householdRecipes(recipes) {
  return (recipes || []).filter((r) => r.isCustom || r.hasOverride)
    .sort((a, b) => String(a.title).localeCompare(String(b.title), 'fr'));
}

function recipeToText(r) {
  const lines = [String(r.title || 'Sans titre').toUpperCase()];
  if (r.subtitle) lines.push(r.subtitle);
  const meta = [];
  if (r.baseServings) meta.push(`${r.baseServings} portion${r.baseServings > 1 ? 's' : ''}`);
  if (r.prepMinutes) meta.push(`${r.prepMinutes} min`);
  if (r.difficulty) meta.push(r.difficulty);
  meta.push(r.isCustom ? 'recette ajoutée' : 'recette de la bibliothèque modifiée');
  lines.push(meta.join(' · '));
  if (r.tags && r.tags.length) lines.push(`Tags : ${r.tags.join(', ')}`);
  const source = r.sourceUrl || r.url;
  if (source) lines.push(`Source : ${source}`);
  if (r.ingredients && r.ingredients.length) {
    lines.push('', 'Ingrédients');
    for (const i of r.ingredients) lines.push(`- ${formatQty(i.qty, i.unit)} ${i.label || i.name}`);
  }
  if (r.steps && r.steps.length) {
    lines.push('', 'Étapes');
    r.steps.forEach((s, k) => lines.push(`${k + 1}. ${s}`));
  }
  return lines.join('\n');
}

/** Texte lisible des recettes (déjà filtrées par householdRecipes). */
export function recipesToText(recipes, now = new Date()) {
  const head = `Frigo Futé — recettes du foyer (${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()})`;
  const list = recipes || [];
  if (!list.length) return `${head}\n\nAucune recette ajoutée ou modifiée.\n`;
  const sep = '\n\n' + '-'.repeat(40) + '\n\n';
  return `${head}\n${list.length} recette${list.length > 1 ? 's' : ''}\n\n` + list.map(recipeToText).join(sep) + '\n';
}
