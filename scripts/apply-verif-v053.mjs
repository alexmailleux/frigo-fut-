// Usage unique (v0.5.3) : applique à js/ingredients-data.js (version v0.5.2) les décisions du
// tableau de vérification rempli par Alex le 29/11/2026. node scripts/apply-verif-v053.mjs
import fs from 'node:fs';
import { INGREDIENTS, RECIPE_NAME_MAP } from '../js/ingredients-data.js';

// copie de normText (ingredients-ref.js), qui ne peut pas être importé avant la génération
const normText = (s) => String(s ?? '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/[’`]/g, "'").normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9' -]/g, ' ').replace(/['-]/g, ' ').replace(/\s+/g, ' ').trim();

const file = new URL('../js/ingredients-data.js', import.meta.url);
if (INGREDIENTS.some((i) => i[0] === 'Feuilles de lasagne')) { console.log('Déjà appliqué.'); process.exit(0); }
const list = INGREDIENTS.map((i) => [i[0], i[1], i[2], [...i[3]], [...i[4]]]);
const get = (n) => { const e = list.find((i) => i[0] === n); if (!e) throw new Error('introuvable : ' + n); return e; };
const low = (s) => s.toLowerCase();
const dropAlias = (e, a) => { const i = e[4].findIndex((x) => low(x) === low(a)); if (i < 0) throw new Error(`alias « ${a} » absent de ${e[0]}`); return e[4].splice(i, 1)[0]; };

// 1. Variétés : [nom, ingrédient d'origine, type, unités, alias repris de l'origine, autres alias]
const V = [
  ['Penne', 'Pâtes', null, null, ['Penne']], ['Rigatoni', 'Pâtes', null, null, ['Rigatoni']], ['Linguine', 'Pâtes', null, null, ['Linguine']],
  ['Casarecce', 'Pâtes', null, null, ['Casarecce']], ['Conchiglie', 'Pâtes', null, null, ['Conchiglie']],
  ['Pâtes de riz', 'Pâtes', null, null, ['pâtes à la semoule de riz']],
  ['Riz basmati', 'Riz', null, null, ['Riz basmati']], ['Riz jasmin', 'Riz', null, null, ['Riz jasmin']], ['Riz long grain', 'Riz', null, null, ['Riz long grain']],
  ['Riz à risotto', 'Riz', null, null, ['Riz pour risotto'], ['riz risotto']], ['Riz rond', 'Riz', null, null, ['Riz rond']],
  ['Couscous perlé', 'Couscous', null, null, ['Couscous perlé']], ['Semoule complète', 'Semoule', null, null, ['Semoule complète']],
  ['Nouilles chinoises', 'Nouilles', null, null, ['Nouilles chinoises']], ['Nouilles complètes', 'Nouilles', null, null, ['Nouilles complètes']], ['Vermicelles', 'Nouilles', null, null, ['vermicelles']],
  ['Vermicelles de riz', 'Nouilles de riz', null, null, ['Vermicelles de riz']], ['Nouilles plates de riz', 'Nouilles de riz', null, null, ['Nouilles plates de riz']],
  ['Tomate cerise', 'Tomate', null, null, ['Tomates cerises rouges'], ['tomates cerises']],
  ['Tomate roma', 'Tomate', null, null, ['Mini-tomates roma', 'Tomate prune', 'Tomates prunes']],
  ['Tomates en cubes (conserve)', 'Tomate', 'conserve', ['boîte', 'g'], ['Cubes de tomates', 'Cubes de tomate']],
  ['Tomates concassées', 'Passata', null, ['boîte', 'g', 'ml'], ['Tomates concassées égouttées']],
  ['Huile de sésame', 'Huile', null, null, ['Huile de sésame']], ['Huile de tournesol', 'Huile', null, null, ['Huile de tournesol']], ["Huile d'arachide", 'Huile', null, null, ["huile d'arachide"]],
  ['Cassonade', 'Sucre', null, null, ['Cassonade', 'sucre roux']], ['Sucre en morceaux', 'Sucre', null, ['pièce', 'g'], ['sucre en morceaux']],
  ['Farine de sarrasin', 'Farine', null, null, ['Farine de sarrasin']],
  ['Maïzena', 'Fécule', null, null, ['maïzena']], ['Fécule de pomme de terre', 'Fécule', null, null, ['fécule de pomme de terre']],
  ['Panko', 'Chapelure', null, null, ['Chapelure panko']], ['Poivre 4 épices', 'Poivre', null, null, ['Poivre 4 épices']], ['Gros sel', 'Sel', null, ['pincée', 'cc', 'g'], ['Gros sel']],
  ['Curry vert', 'Curry', null, null, ['Épices de curry vert']], ['Curry jaune', 'Curry', null, null, ['Épices de curry jaune']],
  ['Graines de coriandre', 'Coriandre en poudre', null, null, ['graines de coriandre']],
  ['Matière grasse', 'Beurre', null, null, ['Matière grasse']], ['Beurre allégé', 'Beurre', null, null, ['Beurre allégé']],
  ['Crème de coco', 'Lait de coco', null, null, ['crème de coco']],
  ['Fromage à la grecque', 'Feta', null, null, ['Fromage à la grecque']], ['Grana Padano', 'Parmesan', null, null, ['Copeaux de Grana Padano AOP']],
  ['Chèvre frais', 'Fromage de chèvre', null, null, ['Fromage de chèvre frais']], ['Bûche de chèvre', 'Fromage de chèvre', null, null, ['Fromage de chèvre en bûche']],
  ['Bouchées de chèvre au miel', 'Fromage de chèvre', null, ['pièce', 'g'], ['Bouchées de chèvre au miel']],
  ['Jalapeño', 'Piment', null, null, ['Jalapeño']], ['Piment oiseau', 'Piment', null, null, ['Piment oiseau']], ['Piment rouge', 'Piment', null, null, ['Piment rouge']],
  ['Piment vert', 'Piment', null, null, ['Piment vert', 'piments verts']], ['Purée de piment', 'Piment', 'sauce', ['cc', 'cs'], ['Purée de piment']],
  ['Purée de gingembre', 'Gingembre', 'sauce', ['cc', 'cs'], ['Purée de gingembre']],
  ['Persil plat', 'Persil', null, null, ['Persil plat', 'Persil plat frais']], ['Persil frisé', 'Persil', null, null, ['persil frisé', 'Persil frisé frais']],
  ['Ciboulette chinoise', 'Ciboulette', null, null, ['Ciboulette chinoise']], ['Ciboulette thaï', 'Ciboulette', null, null, ['Ciboulette thaï']],
  ['Champignon de Paris', 'Champignon', null, null, ['Champignons de Paris', 'champignon de paris']],
  ['Champignon parfumé', 'Champignon', null, null, ['champignons parfumés']], ['Champignons en boîte', 'Champignon', 'conserve', ['boîte', 'g'], ['Champignons de Paris en boîte']],
  ['Poivron rouge', 'Poivron', null, null, ['Poivron rouge', 'poivrons rouges']], ['Poivron pointu', 'Poivron', null, null, ['Poivron rouge pointu', 'Poivron vert pointu']],
  ['Carotte jaune', 'Carotte', null, null, ['Carotte jaune']], ['Brocoli bimi', 'Brocoli', null, null, ['Brocoli Bimi']], ['Céleri-branche', 'Céleri', null, ['branche', 'pièce', 'g'], ['Céleri-branche']],
  ['Épinards surgelés', 'Épinards', null, ['g', 'sachet'], ['Épinards surgelés']], ['Haricots plats', 'Haricots verts', null, null, ['Haricots plats coupés']],
  ['Mandarine', 'Clémentine', null, null, ['mandarine']], ['Pommes de terre grenailles', 'Pomme de terre', null, null, ['Grenailles']],
  ['Amandes effilées', 'Amande', null, null, ['Amandes effilées']],
  ["Selle d'agneau", 'Agneau', null, null, ["Selles d'agneau ou morceaux tendres désossés"], ["selles d'agneau"]],
  ['Aiguillettes de poulet', 'Blanc de poulet', null, null, ['Aiguillettes de poulet']], ['Escalope de poulet', 'Blanc de poulet', null, null, ['Escalopes de poulet', 'escalopes de poulet coupées en tranches fines']],
  ['Gyros de poulet', 'Blanc de poulet', null, null, ['Gyros de poulet']], ['Poulet kebab', 'Blanc de poulet', null, null, ['Émincés de poulet aux épices kebab']],
  ['Poitrine de porc', 'Porc', null, null, ['Poitrine de porc laquée']], ['Échine de porc', 'Porc', null, null, ['échine de porc']],
  ['Paleron', 'Bœuf', null, null, ['Paleron ou bourguignon de bœuf']], ['Jambon fumé', 'Jambon', null, null, ['Tranches de jambon fumé']],
  ['Chair à saucisse', 'Saucisse', null, ['g'], ['Chair à saucisse (optionnel)']], ['Saucisse fumée', 'Saucisse', null, null, ['Saucisses fumées']],
  ['Burger de sanglier', 'Sanglier', null, ['pièce', 'g'], ['Burger de sanglier']], ['Boulettes de cerf', 'Cerf haché', null, ['pièce', 'g'], ['Boulettes de cerf aux herbes de Provence']],
  ['Mayonnaise végétale', 'Mayonnaise', null, null, ['Mayonnaise végétale']], ['Mayonnaise au citron et poivre noir', 'Mayonnaise', null, null, ['Mayonnaise au citron et poivre noir']],
  ["Moutarde à l'ancienne", 'Moutarde', null, null, ["Moutarde à l'ancienne"]], ['Sauce soja sucrée', 'Sauce soja', null, null, ['Sauce soja sucrée']],
  ['Sauce yakitori', 'Sauce teriyaki', null, null, ['sauce Yakitori']], ['Sauce de poisson vegan', 'Sauce de poisson', null, null, ['Sauce de poisson vegan']],
  ['Coulis de tomate', 'Sauce tomate', null, ['ml', 'cs'], ['coulis de tomate', 'coulis']],
  ['Vinaigre blanc', 'Vinaigre', null, null, ['vinaigre blanc']], ['Vinaigre balsamique blanc', 'Vinaigre balsamique', null, null, ['Vinaigre balsamique blanc']],
];
for (const [name, baseName, type, units, moved, extra = []] of V) {
  const base = get(baseName);
  const al = [...moved.map((a) => dropAlias(base, a)), ...extra].filter((a) => low(a) !== low(name));
  list.push([name, type || base[1], 0, units || [...base[3]], al]);
}
get('Huile de colza')[4].push(dropAlias(get('Huile'), 'huile végétale de colza'));
get('Vinaigre de riz')[4].push(dropAlias(get('Vinaigre'), 'Vinaigre japonais'));

// 2. Fusions [retiré, conservé]
const merge = (from, to) => {
  const a = get(from), b = get(to);
  for (const x of [from, ...a[4]]) if (low(x) !== low(to) && !b[4].some((y) => low(y) === low(x))) b[4].push(x);
  list.splice(list.indexOf(a), 1);
};
const rename = (from, to) => { const e = get(from); e[0] = to; e[4].unshift(from); };
rename('Pâtes à lasagnes', 'Feuilles de lasagne'); merge('Lasagne', 'Feuilles de lasagne'); get('Feuilles de lasagne')[4].push('feuilles de lasagnes');
rename('Sauce au beurre blanc', 'Beurre blanc');
for (const [f, to] of [['Coriandre en poudre', 'Coriandre'], ['Coriandre moulue', 'Coriandre'], ['Persil séché', 'Persil'], ['Origan séché', 'Origan'], ['Romarin séché', 'Romarin'],
  ['Ail semoule', 'Ail en poudre'], ['Gingembre en poudre', 'Gingembre moulu'], ['Maïs doux', 'Maïs'], ['Dos de cabillaud', 'Cabillaud'], ['Jambon blanc', 'Jambon'],
  ['Lait de coco en boîte', 'Lait de coco'], ['Sauce pesto', 'Pesto'], ['Pâte de tomate', 'Concentré de tomate'], ['Sambal oelek', 'Sambal'], ['Jus de citron', 'Citron']]) merge(f, to);
get('Citron vert')[4].push('jus de citron vert');
for (const n of ['Coriandre', 'Persil', 'Origan']) get(n)[3] = ['bouquet', 'g', 'cc'];
get('Romarin')[3] = ['branche', 'bouquet', 'cc'];

// 3. Basiques : uniquement la liste validée (+ variétés qui héritent de leur origine)
const YES = new Set(['Sucre vanillé','Beurre','Ail en poudre','Bouillon de bœuf','Bouillon de légumes','Bouillon de poisson','Bouillon de volaille','Cannelle','Cardamome','Clou de girofle','Cumin','Curcuma','Curry','Eau','Farine','Fécule','Gingembre moulu','Herbes de Provence','Huile',"Huile d'olive",'Huile de colza','Laurier','Levure','Levure chimique','Miel','Muscade','Mélange 5 épices','Paprika',"Piment d'Espelette",'Piment de Cayenne','Piment en poudre','Poivre','Ras el hanout','Sauce soja','Sel','Sucre','Vinaigre','Vinaigre balsamique','Vinaigre de vin',
  'Huile de sésame','Huile de tournesol',"Huile d'arachide",'Sucre en morceaux','Farine de sarrasin','Maïzena','Fécule de pomme de terre','Poivre 4 épices','Gros sel','Curry vert','Curry jaune','Graines de coriandre','Matière grasse','Beurre allégé','Vinaigre blanc','Vinaigre balsamique blanc']);
for (const n of YES) get(n);
for (const e of list) e[2] = YES.has(e[0]) ? 1 : 0;

// 4. Entrées reconnues (recettes existantes) mais jamais suggérées
const HIDDEN = ['Béchamel', 'Nem', 'Tortelloni ricotta-épinards', 'Beurre blanc'];
HIDDEN.forEach(get);

// 5. Familles : taper le nom d'une famille propose ses variétés (ordre = ordre d'affichage)
const FAMILIES = {
  'Pâtes': ['Penne', 'Spaghetti', 'Rigatoni', 'Linguine', 'Tagliatelle', 'Fusilli', 'Farfalle', 'Casarecce', 'Conchiglie', 'Macaroni', 'Coquillette', 'Torsade', 'Pâtes de riz'],
  'Riz': ['Riz basmati', 'Riz jasmin', 'Riz long grain', 'Riz à risotto', 'Riz rond'],
  'Semoule': ['Semoule complète', 'Couscous perlé'],
  'Nouilles': ['Nouilles chinoises', 'Nouilles complètes', 'Nouilles de blé', 'Nouilles de riz', 'Nouilles udon', 'Nouilles plates de riz', 'Vermicelles', 'Vermicelles de riz'],
  'Nouilles de riz': ['Vermicelles de riz', 'Nouilles plates de riz'],
  'Tomate': ['Tomate cerise', 'Tomate roma', 'Tomates en cubes (conserve)', 'Tomates concassées', 'Tomates pelées'],
  'Passata': ['Tomates concassées'],
  'Huile': ["Huile d'olive", 'Huile de tournesol', 'Huile de sésame', "Huile d'arachide", 'Huile de colza', 'Huile de coco'],
  'Sucre': ['Cassonade', 'Sucre en morceaux', 'Sucre vanillé'],
  'Farine': ['Farine de sarrasin'],
  'Fécule': ['Maïzena', 'Fécule de pomme de terre'],
  'Chapelure': ['Panko'],
  'Poivre': ['Poivre 4 épices'],
  'Sel': ['Gros sel'],
  'Curry': ['Curry vert', 'Curry jaune'],
  'Coriandre': ['Graines de coriandre'],
  'Beurre': ['Beurre allégé', 'Matière grasse'],
  'Fromage': ['Fromage râpé', 'Fromage frais', 'Fromage blanc', 'Fromage à la grecque', 'Grana Padano', 'Fromage de chèvre', 'Fromage bleu', 'Fromage à tartiner'],
  'Fromage de chèvre': ['Chèvre frais', 'Bûche de chèvre', 'Bouchées de chèvre au miel'],
  'Piment': ['Piment rouge', 'Piment vert', 'Piment oiseau', 'Jalapeño', 'Purée de piment'],
  'Gingembre': ['Purée de gingembre'],
  'Persil': ['Persil plat', 'Persil frisé'],
  'Champignon': ['Champignon de Paris', 'Champignon parfumé', 'Champignon portobello', 'Champignons en boîte'],
  'Poivron': ['Poivron rouge', 'Poivron pointu'],
  'Clémentine': ['Mandarine'],
  'Pomme de terre': ['Pommes de terre grenailles'],
  'Agneau': ["Gigot d'agneau", "Selle d'agneau"],
  'Porc': ['Poitrine de porc', 'Échine de porc'],
  'Bœuf': ['Paleron'],
  'Jambon': ['Jambon fumé'],
  'Saucisse': ['Saucisse fumée', 'Chair à saucisse'],
  'Sanglier': ['Burger de sanglier'],
  'Cerf haché': ['Boulettes de cerf'],
  'Vinaigre': ['Vinaigre de vin', 'Vinaigre balsamique', 'Vinaigre de cidre', 'Vinaigre de riz', 'Vinaigre blanc'],
  'Vinaigre balsamique': ['Vinaigre balsamique blanc'],
  'Sauce soja': ['Sauce soja sucrée'],
  'Sauce teriyaki': ['Sauce yakitori'],
  'Sauce de poisson': ['Sauce de poisson vegan'],
  'Sauce tomate': ['Coulis de tomate'],
  'Mayonnaise': ['Mayonnaise végétale', 'Mayonnaise au citron et poivre noir'],
  'Moutarde': ["Moutarde à l'ancienne"],
  'Blanc de poulet': ['Aiguillettes de poulet', 'Escalope de poulet', 'Gyros de poulet', 'Poulet kebab'],
  'Couscous': ['Couscous perlé'],
  'Lait de coco': ['Crème de coco'],
  'Ciboulette': ['Ciboulette chinoise', 'Ciboulette thaï'],
  'Carotte': ['Carotte jaune'],
  'Brocoli': ['Brocoli bimi'],
  'Céleri': ['Céleri-branche'],
  'Épinards': ['Épinards surgelés'],
  'Haricots verts': ['Haricots plats'],
  'Amande': ['Amandes effilées'],
};
// « Fromage » est un nom de famille sans ingrédient du même nom
for (const [h, m] of Object.entries(FAMILIES)) { if (h !== 'Fromage') get(h); m.forEach(get); }

// 6. Table des noms de recettes : réalignée sur les nouveaux noms
const NEW = new Set(V.map((v) => v[0]));
const label = new Map();
for (const e of list) for (const l of [e[0], ...e[4]]) { const k = normText(l); if (!label.has(k)) label.set(k, e[0]); }
for (const e of list) label.set(normText(e[0]), e[0]);
const RENAMED = { 'Pâtes à lasagnes': 'Feuilles de lasagne', 'Lasagne': 'Feuilles de lasagne', 'Sauce au beurre blanc': 'Beurre blanc', 'Coriandre en poudre': 'Coriandre', 'Coriandre moulue': 'Coriandre',
  'Persil séché': 'Persil', 'Origan séché': 'Origan', 'Romarin séché': 'Romarin', 'Ail semoule': 'Ail en poudre', 'Gingembre en poudre': 'Gingembre moulu', 'Maïs doux': 'Maïs', 'Dos de cabillaud': 'Cabillaud',
  'Jambon blanc': 'Jambon', 'Lait de coco en boîte': 'Lait de coco', 'Sauce pesto': 'Pesto', 'Pâte de tomate': 'Concentré de tomate', 'Sambal oelek': 'Sambal', 'Jus de citron': 'Citron' };
const changed = [];
const map = {};
for (const [raw, vals] of Object.entries(RECIPE_NAME_MAP)) {
  let out = vals.map((v) => RENAMED[v] || v);
  const own = label.get(normText(raw));
  // réaligne seulement vers une entrée créée en v0.5.3 (les autres choix validés en v0.5.2 restent)
  if (vals.length === 1 && own && (NEW.has(own) || own === 'Vinaigre de riz' || own === 'Huile de colza')) out = [own];
  map[raw] = out;
  if (JSON.stringify(out) !== JSON.stringify(vals)) changed.push(`${raw} : ${vals} -> ${out}`);
}

// 7. Écriture
let src = fs.readFileSync(file, 'utf8');
const block = (name, body) => {
  const re = new RegExp(`export const ${name} = [\\[{]\\n[\\s\\S]*?\\n[\\]}];`);
  if (!re.test(src)) throw new Error('bloc ' + name);
  src = src.replace(re, () => body);
};
const row = (e) => '  [' + [JSON.stringify(e[0]), JSON.stringify(e[1]), e[2], '[' + e[3].map((x) => JSON.stringify(x)).join(', ') + ']', '[' + e[4].map((x) => JSON.stringify(x)).join(', ') + ']'].join(', ') + ']';
block('INGREDIENTS', `export const INGREDIENTS = [\n${list.map(row).join(',\n')}\n];`);
block('RECIPE_NAME_MAP', `export const RECIPE_NAME_MAP = ${JSON.stringify(map, null, 1)};`);
src = src.replace(/^\/\* GÉNÉRÉ[\s\S]*?\*\//, '/* GÉNÉRÉ — référentiel v0.5.2, puis décisions v0.5.3 d\'Alex (scripts/apply-verif-v053.mjs, 29/11/2026).\n * Ne pas éditer à la main : corriger dans une feuille de validation puis régénérer. */');
src += `\n/** Reconnus pour les recettes existantes, jamais suggérés dans un champ ingrédient. */\nexport const HIDDEN_INGREDIENTS = ${JSON.stringify(HIDDEN)};\n\n/** Famille -> variétés. Taper le nom de la famille les propose ; le filtre de recettes les inclut. */\nexport const FAMILIES = ${JSON.stringify(FAMILIES, null, 1)};\n`;
fs.writeFileSync(file, src);
console.log(`${INGREDIENTS.length} -> ${list.length} ingrédients ; ${changed.length} correspondances de recettes modifiées`);
console.log(changed.join('\n'));
