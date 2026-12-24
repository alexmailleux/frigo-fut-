// node scripts/test-referentiel-v053.mjs — décisions d'Alex (tableau de vérification, 29/11/2026)
// Non-régression des filtres : git show 1067f18:js/ingredients-data.js > /tmp/old-data.mjs && OLD_DATA=/tmp/old-data.mjs node scripts/test-referentiel-v053.mjs
import assert from 'node:assert/strict';
import { RECIPES } from '../js/recipes-data.js';
import { INGREDIENTS } from '../js/ingredients-data.js';
import { resolveIngredient, canonicalName, suggestIngredients, getIngredient, isStaple, recipeHasIngredient, recipeIngredientCanons, rayonOf, allowedUnits, unitOptionsFor } from '../js/ingredients-ref.js';
import { isBasicLine } from '../js/recipe-lines.js';

const failures = [];
const t = (label, fn) => { try { fn(); } catch (e) { failures.push(label + ' : ' + e.message.split('\n').slice(0, 4).join(' ')); } };
const canon = (a, b) => t(`« ${a} » -> ${b}`, () => assert.equal(canonicalName(a), b));

// Variétés gardées, pluriels et orthographe unifiés
for (const n of ['Penne', 'Rigatoni', 'Linguine', 'Casarecce', 'Conchiglie', 'Riz basmati', 'Riz jasmin', 'Riz long grain', 'Riz à risotto', 'Riz rond',
  'Couscous perlé', 'Tomate cerise', 'Tomate roma', 'Huile de sésame', 'Cassonade', 'Maïzena', 'Panko', 'Champignon de Paris', 'Champignon', 'Piment rouge',
  "Selle d'agneau", 'Matière grasse', 'Crème de coco', 'Graines de coriandre', 'Persil plat', "Gigot d'agneau", 'Rôti de porc', 'Choucroute', 'Cuisse de canard confite']) {
  t(`existe : ${n}`, () => assert.ok(getIngredient(n)));
}
canon('penne', 'Penne'); canon('riz basmati', 'Riz basmati'); canon('riz pour risotto', 'Riz à risotto');
canon('cassonade', 'Cassonade'); canon('sucre roux', 'Cassonade'); canon('champignons de paris', 'Champignon de Paris'); canon('champignons', 'Champignon');
canon("selles d'agneau", "Selle d'agneau"); canon('crème', 'Crème liquide'); canon('tomates cerises', 'Tomate cerise');
canon('poivrons rouges', 'Poivron rouge'); canon('grenailles', 'Pommes de terre grenailles'); canon('spaghettis', 'Spaghetti');
// Fusions
canon('lasagne', 'Feuilles de lasagne'); canon('lasagnes', 'Feuilles de lasagne'); canon('pâtes à lasagnes', 'Feuilles de lasagne');
canon('coriandre en poudre', 'Coriandre'); canon('coriandre moulue', 'Coriandre'); canon('persil séché', 'Persil'); canon('origan séché', 'Origan');
canon('romarin séché', 'Romarin'); canon('thym séché', 'Thym'); canon('ail semoule', 'Ail en poudre'); canon('gingembre en poudre', 'Gingembre moulu');
canon('jus de citron', 'Citron'); canon('jus de citron vert', 'Citron vert'); canon('maïs doux', 'Maïs'); canon('dos de cabillaud', 'Cabillaud');
canon('jambon blanc', 'Jambon'); canon('lait de coco en boîte', 'Lait de coco'); canon('sauce pesto', 'Pesto'); canon('pâte de tomate', 'Concentré de tomate');
canon('sambal oelek', 'Sambal'); canon('sauce au beurre blanc', 'Beurre blanc');
for (const n of ['Lasagne', 'Pâtes à lasagnes', 'Coriandre en poudre', 'Coriandre moulue', 'Persil séché', 'Origan séché', 'Romarin séché', 'Ail semoule',
  'Gingembre en poudre', 'Jus de citron', 'Maïs doux', 'Dos de cabillaud', 'Jambon blanc', 'Lait de coco en boîte', 'Sauce pesto', 'Pâte de tomate', 'Sambal oelek', 'Sauce au beurre blanc']) {
  t(`retiré : ${n}`, () => assert.equal(getIngredient(n), null));
}

// Basiques : la liste validée
const YES = ['Sucre vanillé','Beurre','Ail en poudre','Bouillon de bœuf','Bouillon de légumes','Bouillon de poisson','Bouillon de volaille','Cannelle','Cardamome','Clou de girofle','Cumin','Curcuma','Curry','Eau','Farine','Fécule','Gingembre moulu','Herbes de Provence','Huile',"Huile d'olive",'Huile de colza','Laurier','Levure','Levure chimique','Miel','Muscade','Mélange 5 épices','Paprika',"Piment d'Espelette",'Piment de Cayenne','Piment en poudre','Poivre','Ras el hanout','Sauce soja','Sel','Sucre','Vinaigre','Vinaigre balsamique','Vinaigre de vin',
  'Huile de sésame','Huile de tournesol',"Huile d'arachide",'Sucre en morceaux','Farine de sarrasin','Maïzena','Fécule de pomme de terre','Poivre 4 épices','Gros sel','Curry vert','Curry jaune','Graines de coriandre','Matière grasse','Beurre allégé','Vinaigre blanc','Vinaigre balsamique blanc'];
t('liste des basiques exacte', () => assert.deepEqual(INGREDIENTS.filter((i) => i[2]).map((i) => i[0]).sort(), [...YES].sort()));
for (const n of ['Cassonade', 'Agneau', 'Oignon', 'Ail', 'Moutarde', 'Mayonnaise', "Selle d'agneau"]) t(`pas basique : ${n}`, () => assert.equal(isStaple(n), false));

// Suggestions par famille
t('« pâte » : penne, spaghetti, rigatoni en tête', () => assert.deepEqual(suggestIngredients('pâte', 6).slice(0, 4), ['Pâtes', 'Penne', 'Spaghetti', 'Rigatoni']));
t('« pâte » garde pâte brisée', () => assert.ok(suggestIngredients('pâte', 6).includes('Pâte brisée')));
t('« pate » sans accent', () => assert.ok(suggestIngredients('pate', 6).includes('Casarecce')));
t('« riz » : variétés', () => assert.ok(['Riz basmati', 'Riz jasmin', 'Riz rond'].every((n) => suggestIngredients('riz', 6).includes(n))));
t('« sucre » : cassonade', () => assert.ok(suggestIngredients('sucre', 6).includes('Cassonade')));
t('« vin » ne déclenche pas la famille Vinaigre', () => assert.ok(suggestIngredients('vin', 6).includes('Vin blanc')));
t('pâte de curry reste précise', () => assert.equal(suggestIngredients('pâte de c', 6)[0], 'Pâte de curry'));
// Milieu de mot conservé (décision d'Alex), gigot conservé
t('« agn »', () => { const s = suggestIngredients('agn', 8); for (const n of ['Agneau', "Gigot d'agneau", 'Champignon', 'Oignon']) assert.ok(s.includes(n), n + ' absent de ' + s); });
// Entrées masquées : reconnues, jamais suggérées
for (const [q, n] of [['béchamel', 'Béchamel'], ['nem', 'Nem'], ['beurre blanc', 'Beurre blanc']]) {
  t(`masqué : ${n}`, () => { assert.equal(canonicalName(q), n); for (const x of [q, q.slice(0, 3), n]) assert.ok(!suggestIngredients(x, 20).includes(n), 'suggéré pour ' + x); });
}
// Retouches du 24/12/2026
t('Origan : épice, au rayon Épicerie, en cc', () => { assert.equal(rayonOf('Origan'), 'Épicerie & féculents'); assert.equal(allowedUnits('Origan')[0], 'cc'); });
t('Origan : basique en cc, à acheter s\'il est frais', () => { assert.ok(isBasicLine('Origan', 'cc')); assert.ok(!isBasicLine('Origan frais', 'g')); });
for (const [q, n, r] of [['guanciale', 'Guanciale', 'Viandes & poissons'], ['Guaciale', 'Guanciale', 'Viandes & poissons'], ['pecorino', 'Pecorino romano', 'Produits laitiers & œufs']]) {
  t(`connu : ${q}`, () => { assert.equal(canonicalName(q), n); assert.equal(rayonOf(q), r); assert.ok(unitOptionsFor(q).includes('kg')); });
}
t('tortelloni proposés à la saisie', () => assert.equal(suggestIngredients('tortel', 6)[0], 'Tortelloni ricotta-épinards'));
for (const n of ['Falafel', 'Houmous']) t(`gardé : ${n}`, () => assert.ok(suggestIngredients(n, 6).includes(n)));

// Filtre des recettes : une famille trouve ses variétés, une variété reste précise
const withIng = (c) => RECIPES.filter((r) => recipeHasIngredient(r.ingredients, c));
t('filtre Pâtes trouve les recettes de penne', () => { const all = new Set(withIng('Pâtes')); assert.ok(withIng('Penne').length > 0); for (const r of withIng('Penne')) assert.ok(all.has(r)); });
t('filtre Penne précis', () => assert.ok(withIng('Penne').every((r) => r.ingredients.some((i) => /penne/i.test(i.name)))));
// Herbe fusionnée : la formulation « séché / moulu / en poudre » reste en épicerie
for (const n of ['coriandre en poudre', 'Coriandre moulue', 'persil séché', 'Origan séché']) t(`rayon sec : ${n}`, () => assert.equal(rayonOf(n), 'Épicerie & féculents'));
for (const n of ['Coriandre', 'Coriandre fraîche', 'Persil plat']) t(`rayon frais : ${n}`, () => assert.equal(rayonOf(n), 'Fruits & légumes'));

// Non-régression : un filtre garde toutes les lignes qu'il trouvait en v0.5.2
// (exceptions voulues : « fromage à la grecque » n'est plus de la feta, le Grana Padano n'est plus du parmesan)
const MOVED = new Set(['Fromage à la grecque|Feta', 'Copeaux de Grana Padano AOP|Parmesan']);
if (process.env.OLD_DATA) {
  const old = await import(process.env.OLD_DATA);
  t('filtre : aucune recette perdue par rapport à la v0.5.2', () => {
    const lost = new Set();
    for (const [raw, vals] of Object.entries(old.RECIPE_NAME_MAP)) for (const v of vals) {
      if (!getIngredient(v) || MOVED.has(raw + '|' + v)) continue;
      if (!recipeHasIngredient([{ name: raw }], v)) lost.add(v + ' ⟵ ' + raw);
    }
    assert.equal([...lost].join(' ; '), '');
  });
}
t('toutes les lignes de recettes restent reconnues', () => {
  const lost = []; for (const r of RECIPES) for (const i of r.ingredients) { const c = recipeIngredientCanons(i.name); if (!c.length || c.some((n) => !getIngredient(n))) lost.push(i.name + ' -> ' + c); }
  assert.deepEqual([...new Set(lost)], []);
});

console.log(failures.length ? failures.map((f) => '✗ ' + f).join('\n') + `\n${failures.length} échec(s)` : 'OK — référentiel v0.5.3');
process.exit(failures.length ? 1 : 0);
