// Test du référentiel : node scripts/test-ingredients-ref.mjs
import { resolveIngredient, suggestIngredients, allowedUnits, canonicalFromRecipeName, templateAcceptsType, ingredientType, normalizeUnit } from '../js/ingredients-ref.js';
import { INGREDIENTS } from '../js/ingredients-data.js';
let fail = 0;
const eq = (label, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) { fail++; console.log('✗', label, '=>', JSON.stringify(got), 'attendu', JSON.stringify(want)); } };
const res = (s) => resolveIngredient(s).ingredient;
// fautes de frappe
for (const [t, w] of [['carote','Carotte'],['carotes','Carotte'],['tomatte','Tomate'],['courjette','Courgette'],['champignion','Champignon'],['pome de terre','Pomme de terre'],['oignion','Oignon'],['echalotte','Échalote'],['percil','Persil'],['corriandre','Coriandre'],['somon','Saumon'],['cabilleau','Cabillaud'],['poullet','Poulet'],['mozarela','Mozzarella'],['parmezan','Parmesan'],['huile dolive','Huile d\'olive'],['gingenbre','Gingembre'],['cumun','Cumin'],['paprica','Paprika'],['beure','Beurre'],['bananne','Banane'],['patates','Pomme de terre'],['œufs','Œuf'],['ail hachée','Ail'],['yahourt','Yaourt']]) eq('faute ' + t, res(t), w);
eq('ambigu poiron', resolveIngredient('poiron').status, 'ambiguous');
eq('inconnu xyz', resolveIngredient('xyz').status, 'unknown');
eq('variante', resolveIngredient('tomates anciennes').status, 'variant');
eq('variété exacte', res('tomates cerises'), 'Tomate cerise');
// recettes
eq('composé', canonicalFromRecipeName('Persil plat et ciboulette frais'), ['Persil', 'Ciboulette']);
eq('simple', canonicalFromRecipeName('Gousses d\'ail écrasées'), ['Ail']);
// unités
eq('unités carotte', allowedUnits('Carotte'), ['pièce', 'g']);
eq('unités eau', allowedUnits('Eau'), ['ml', 'l', 'cs']);
eq('kg->g', normalizeUnit(2, 'kg'), { qty: 2000, unit: 'g' });
// gabarits
eq('fruit pas dans soupe', templateAcceptsType('tpl-soupe', 'fruit'), false);
eq('fruit dans salade', templateAcceptsType('tpl-salade', 'fruit'), true);
eq('type carotte', ingredientType('Carotte'), 'legume');
// suggestions
eq('suggest car', suggestIngredients('car')[0], 'Carotte');
// intégrité : 1 à 3 unités, pas de doublon de nom
const seen = new Set();
for (const [n, , , u] of INGREDIENTS) { if (seen.has(n)) { fail++; console.log('✗ doublon', n); } seen.add(n); if (u.length < 1 || u.length > 3) { fail++; console.log('✗ unités', n, u); } }
console.log(fail ? `${fail} échec(s)` : 'OK — tous les tests passent (' + INGREDIENTS.length + ' ingrédients)');
process.exit(fail ? 1 : 0);
