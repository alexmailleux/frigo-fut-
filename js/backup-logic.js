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
  householdSettings: () => ({ defaultServings: null })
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
  return kind === 'txt' ? `frigo-fute-recettes-${isoDay(now)}.txt` : `frigo-fute-sauvegarde-${isoDay(now)}.json`;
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
