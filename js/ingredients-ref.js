/**
 * Référentiel d'ingrédients (v0.5.2) — logique de recherche et de correction.
 * Les données sont dans ingredients-data.js. Aucun branchement dans l'app à ce stade.
 *
 * resolveIngredient(saisie) -> { status, ingredient?, suggestions?, note? }
 *   exact      : nom ou alias connu (singulier/pluriel/accents/casse tolérés)
 *   corrected  : faute de frappe corrigée sans ambiguïté
 *   variant    : « tomates cerises » -> Tomate (à confirmer par l'utilisateur)
 *   ambiguous  : plusieurs candidats, à proposer
 *   unknown    : inconnu, à proposer à l'ajout
 */
import Fuse from 'fuse.js';
import { INGREDIENTS, TYPE_RAYON, TEMPLATE_TYPES, RECIPE_NAME_MAP, CONVERSIONS, FAMILIES, HIDDEN_INGREDIENTS, RARE_INGREDIENTS } from './ingredients-data.js';
import { PACKAGING } from './packaging-data.js';

const HIDDEN = new Set(HIDDEN_INGREDIENTS); // reconnus, jamais proposés
const RARE = new Set(RARE_INGREDIENTS); // proposés après les ingrédients courants
const visible = (names) => names.filter((n) => !HIDDEN.has(n));
const strip = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const NOISE = new Set(['frais', 'fraiche', 'fraiches', 'hache', 'hachee', 'haches', 'hachees', 'emince', 'eminces', 'coupe', 'coupes', 'rape', 'rapee', 'bio', 'de', 'du', 'des', 'la', 'le', 'les', 'd', 'l', 'au', 'aux', 'en', 'et', 'a', 'un', 'une']);
const DRIED = /\b(seche|sechee|seches|sechees|moulu|moulue|en poudre|semoule)\b/;
const KEEP_S = new Set(['pois', 'riz', 'radis', 'mais', 'anis', 'ananas', 'cassis', 'bras', 'ras', 'couscous', 'mesclun', 'brocolis']);

export function normText(s) {
  return strip(String(s ?? '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/[’`]/g, "'"))
    .replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9' -]/g, ' ').replace(/['-]/g, ' ').replace(/\s+/g, ' ').trim();
}
function singular(w) {
  if (w.length <= 3 || KEEP_S.has(w)) return w;
  if (w.endsWith('eaux')) return w.slice(0, -1);
  if (w.endsWith('aux') && w.length > 5) return w.slice(0, -3) + 'al';
  return (w.endsWith('s') || w.endsWith('x')) ? w.slice(0, -1) : w;
}
/** Clé phonétique : tolère doubles lettres, ph/f, c/k/qu, g/j, y/i, h muet. */
export function foldKey(s) {
  let t = normText(s).split(' ').filter((w) => w && !NOISE.has(w)).map(singular).join(' ');
  t = t.replace(/ph/g, 'f').replace(/qu/g, 'k').replace(/c(?=[aou])/g, 'k').replace(/c(?=[eiy])/g, 's')
    .replace(/g(?=[eiy])/g, 'j').replace(/y/g, 'i').replace(/w/g, 'v').replace(/(?<![cs])h/g, '')
    .replace(/(.)\1+/g, '$1').replace(/c(?![eiyh])/g, 'k').replace(/ai|ei/g, 'e').replace(/eau|au/g, 'o')
    .replace(/ou/g, 'u').replace(/e(?= |$)/g, '').replace(/ /g, '');
  return t;
}
function lev(a, b) { // Damerau-Levenshtein
  const m = a.length, n = b.length;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[m][n];
}

// ---------- index (construit une seule fois, à la première utilisation) ----------
let idx = null;
let customList = []; // ingrédients ajoutés par l'utilisateur : [{ name, rayon, units }]
function build() {
  const byName = new Map(), exact = new Map(), folded = new Map(), docs = [];
  for (const [name, type, staple, units, aliases] of INGREDIENTS) {
    const item = { name, type, staple: !!staple, units, rayon: TYPE_RAYON[type] };
    byName.set(name, item);
    const labels = [name, ...aliases];
    docs.push({ name, labels: labels.map(normText) });
    for (const l of labels) {
      const k = normText(l); if (!exact.has(k)) exact.set(k, item);
      const f = foldKey(l); if (!folded.has(f)) folded.set(f, item);
    }
  }
  for (const c of customList) {
    if (byName.has(c.name)) continue; // le référentiel prime
    const item = { name: c.name, type: 'custom', staple: false, units: c.units, rayon: c.rayon, custom: true };
    byName.set(c.name, item);
    docs.push({ name: c.name, labels: [normText(c.name)] });
    const k = normText(c.name); if (!exact.has(k)) exact.set(k, item);
    const f = foldKey(c.name); if (!folded.has(f)) folded.set(f, item);
  }
  const fuse = new Fuse(docs, { keys: ['labels'], threshold: 0.4, ignoreLocation: true, includeScore: true, minMatchCharLength: 2 });
  idx = { byName, exact, folded, foldList: [...folded], fuse };
  return idx;
}
const I = () => idx || build();

export function getIngredient(name) { return I().byName.get(name) || null; }

const _cache = new Map();
export function resolveIngredient(input) {
  const key = String(input ?? '');
  if (_cache.has(key)) return _cache.get(key);
  const r = _resolve(key);
  if (_cache.size > 2000) _cache.clear();
  _cache.set(key, r);
  return r;
}
function _resolve(input) {
  const { exact, folded, foldList, fuse } = I();
  const k = normText(input);
  if (!k) return { status: 'empty' };
  const sk = k.split(' ').map(singular).join(' ');
  const hit = exact.get(k) || exact.get(sk);
  if (hit) return { status: 'exact', ingredient: hit.name };
  const f = foldKey(input);
  if (folded.has(f)) return { status: 'corrected', ingredient: folded.get(f).name };
  // fautes de frappe : distance sur la clé phonétique, puis Fuse en renfort
  const maxD = f.length >= 9 ? 2 : f.length >= 4 ? 1 : 0;
  const cands = [];
  if (maxD) for (const [g, e] of foldList) {
    if (Math.abs(g.length - f.length) > maxD) continue;
    const d = lev(f, g); if (d <= maxD) cands.push([d, e.name]);
  }
  cands.sort((a, b) => a[0] - b[0]);
  const names = [...new Set(cands.map((c) => c[1]))];
  if (names.length === 1 || (cands.length && cands[0][0] < (cands[1]?.[0] ?? 9))) {
    return { status: 'corrected', ingredient: cands[0][1], suggestions: visible(names).slice(0, 3) };
  }
  if (names.length > 1) return { status: 'ambiguous', suggestions: visible(names).slice(0, 4) };
  // variante : on retire les derniers mots (« tomates cerises » -> Tomate)
  const toks = k.split(' ').map(singular);
  for (let i = toks.length - 1; i >= 1; i--) {
    const p = toks.slice(0, i).join(' ');
    const e = exact.get(p) || folded.get(foldKey(p));
    if (e) return { status: 'variant', ingredient: e.name, note: toks.slice(i).join(' ') };
  }
  const fz = fuse.search(k, { limit: 3 });
  if (fz.length && fz[0].score < 0.3) return { status: 'ambiguous', suggestions: visible(fz.map((r) => r.item.name)) };
  return { status: 'unknown' };
}

/** Variétés à proposer quand la saisie est le nom d'une famille (« pâte » -> Pâtes, Penne, Spaghetti…). */
function familyOf(k) {
  const names = [];
  for (const [head, members] of Object.entries(FAMILIES)) {
    const n = normText(head);
    if (k !== n && !(k.length >= Math.max(3, n.length - 1) && n.startsWith(k))) continue;
    for (const m of [head, ...members]) if (getIngredient(m) && !names.includes(m)) names.push(m);
  }
  return names;
}
/** Suggestions pendant la frappe (préfixe, début de mot, phonétique, puis Fuse).
 *  Une famille est toujours proposée en entier : la liste peut alors dépasser `limit`. */
export function suggestIngredients(prefix, limit = 8) {
  const k = normText(prefix);
  if (!k) return [];
  const family = familyOf(k);
  const ranked = rankSuggestions(k, foldKey(prefix), limit);
  if (!family.length) return ranked;
  const others = ranked.filter((n) => !family.includes(n));
  return family.concat(others.slice(0, Math.max(4, limit - family.length)));
}
function rankSuggestions(k, f, limit) {
  const out = [];
  const all = [...INGREDIENTS, ...customList.filter((c) => I().byName.get(c.name)?.custom).map((c) => [c.name, 'custom', 0, c.units, []])];
  for (const [name, , , , aliases] of all) {
    let best = 9;
    for (const l of [name, ...aliases]) {
      const n = normText(l);
      if (n.startsWith(k)) best = Math.min(best, 0);
      else if (n.split(' ').some((w) => w.startsWith(k))) best = Math.min(best, 1);
      else if (foldKey(l).startsWith(f)) best = Math.min(best, 2);
    }
    if (best < 9 && !HIDDEN.has(name)) out.push([best + (RARE.has(name) ? 0.5 : 0), name]);
  }
  out.sort((a, b) => a[0] - b[0] || a[1].length - b[1].length);
  let names = out.slice(0, limit).map((o) => o[1]);
  if (names.length < limit && k.length >= 3) {
    const extra = visible(I().fuse.search(k, { limit: limit + HIDDEN.size }).map((r) => r.item.name)).filter((n) => !names.includes(n));
    names = names.concat(extra).slice(0, limit);
  }
  return names;
}

// ---------- accès aux données ----------
export const ingredientType = (name) => getIngredient(name)?.type ?? null;
export const ingredientRayon = (name) => getIngredient(name)?.rayon ?? null;
/** Rayon d'un nom saisi librement (faute, pluriel, variante…). null si inconnu ou ambigu -> l'appelant se replie sur categorizeIngredient. */
export function rayonOf(input) {
  const r = resolveIngredient(input);
  if (!r.ingredient || r.status === 'ambiguous') return null;
  // une seule fiche par herbe : la formulation dit si on l'achète sèche (épicerie) ou fraîche
  if (ingredientType(r.ingredient) === 'aromate' && DRIED.test(normText(input))) return TYPE_RAYON.epice;
  return ingredientRayon(r.ingredient);
}
export const isStaple = (name) => !!getIngredient(name)?.staple;
export const allowedUnits = (name) => getIngredient(name)?.units ?? null;
export const defaultUnit = (name) => allowedUnits(name)?.[0] ?? null;
export const templateAcceptsType = (templateId, type) => !!TEMPLATE_TYPES[templateId]?.includes(type);

/** Ligne de recette (nom brut) -> liste d'ingrédients canoniques (plusieurs si composé). */
export function canonicalFromRecipeName(rawName) {
  const mapped = RECIPE_NAME_MAP[rawName];
  if (mapped) return mapped;
  const r = resolveIngredient(rawName);
  return r.ingredient ? [r.ingredient] : [rawName];
}

/** Convertit kg->g, l->ml… ; renvoie { qty, unit }. Les autres unités passent telles quelles. */
export function normalizeUnit(qty, unit) {
  const c = CONVERSIONS[unit];
  return c ? { qty: qty * c[1], unit: c[0] } : { qty, unit };
}

/** Unités proposées par défaut pour un ingrédient inconnu. */
export const GENERIC_UNITS = ['g', 'kg', 'ml', 'l', 'cs', 'cc', 'pièce', 'gousse', 'sachet', 'bouquet', 'branche', 'boîte'];

/** Nom canonique si la saisie est reconnue (exacte ou faute corrigée), sinon la saisie nettoyée. */
export function canonicalName(input) {
  const t = String(input ?? '').trim();
  const r = resolveIngredient(t);
  return (r.status === 'exact' || r.status === 'corrected') && r.ingredient ? r.ingredient : t;
}
/** Unités autorisées pour une saisie (1 à 3 si connue ; liste générique sinon). `current` reste toujours visible. */
export function unitOptionsFor(input, current = '') {
  const r = resolveIngredient(input);
  let u = r.ingredient && r.status !== 'ambiguous' ? allowedUnits(r.ingredient) : null;
  u = u && u.length ? [...u] : [...GENERIC_UNITS];
  // v0.7 : l'unité de calcul et de conditionnement restent choisissables, ainsi que kg et l.
  const packaging = r.ingredient && r.status !== 'ambiguous' ? PACKAGING[r.ingredient] : null;
  const extra = [...(packaging ? [packaging.base] : []), ...(u.includes('g') || packaging?.base === 'g' ? ['kg'] : []),
    ...(u.includes('ml') || packaging?.base === 'ml' ? ['l'] : [])];
  for (const x of extra) if (!u.includes(x)) u.push(x);
  if (current && !u.includes(current)) u.push(current);
  return u;
}
/** Unité par défaut d'une saisie (null si inconnue). */
export function defaultUnitFor(input) {
  const r = resolveIngredient(input);
  return r.ingredient && r.status !== 'ambiguous' ? defaultUnit(r.ingredient) : null;
}
/** true si la saisie ne correspond à aucun ingrédient connu. */
export function isNewIngredient(input) {
  return resolveIngredient(input).status === 'unknown';
}

/** Ingrédients canoniques d'une ligne de recette (nom brut) ; [] si non reconnu. */
export function recipeIngredientCanons(rawName) {
  const m = RECIPE_NAME_MAP[rawName];
  if (m) return m;
  const r = resolveIngredient(rawName);
  return r.ingredient && r.status !== 'ambiguous' ? [r.ingredient] : [];
}
/** Une recette contient-elle cet ingrédient (nom canonique) ? Pour un chip hors référentiel : recherche par texte. */
export function recipeHasIngredient(recipeIngredients, chip) {
  if (getIngredient(chip)) {
    const wanted = new Set([chip, ...(FAMILIES[chip] || [])]); // « Pâtes » trouve aussi les penne
    return recipeIngredients.some((i) => recipeIngredientCanons(i.name).some((c) => wanted.has(c)));
  }
  const q = normText(chip);
  return !!q && recipeIngredients.some((i) => normText(i.label || i.name).includes(q));
}

/** Les 5 rayons proposés pour classer un nouvel ingrédient. */
export const RAYONS = ['Fruits & légumes', 'Viandes & poissons', 'Produits laitiers & œufs', 'Épicerie & féculents', 'Autres'];

/** Déclare les ingrédients ajoutés par l'utilisateur (remplace la liste précédente). */
export function registerCustomIngredients(list) {
  customList = (list || [])
    .filter((c) => c && c.name && RAYONS.includes(c.rayon))
    .map((c) => ({ name: String(c.name).trim(), rayon: c.rayon, units: (c.units && c.units.length ? c.units : ['pièce']).slice(0, 3) }));
  idx = null;
  _cache.clear();
}

/** Nom brut d'une ligne des recettes d'origine (déjà rattaché au référentiel par la table de correspondance). */
export const isKnownRecipeName = (name) => !!RECIPE_NAME_MAP[name];
