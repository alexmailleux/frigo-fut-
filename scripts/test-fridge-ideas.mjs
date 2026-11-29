// node scripts/test-fridge-ideas.mjs
import { FRIDGE_TEMPLATES, templateFitKey } from '../js/fridge-ideas.js';
let fail = 0;
const T = (id) => FRIDGE_TEMPLATES.find((t) => t.id === id);
const eq = (l, got, want) => { if (got !== want) { fail++; console.log('✗', l, '=>', got, 'attendu', want); } };
const fits = (id, name) => !!templateFitKey(T(id), { name });
eq('pomme hors soupe', fits('tpl-soupe', 'Pommes'), false);
eq('pomme hors wok', fits('tpl-wok', 'Pomme'), false);
eq('pomme dans salade', fits('tpl-salade', 'Pomme'), true);
eq('carotte dans soupe', fits('tpl-soupe', 'Carottes'), true);
eq('carotte (faute) dans soupe', fits('tpl-soupe', 'carote'), true);
eq('poulet dans wok', fits('tpl-wok', 'Blancs de poulet'), true);
eq('poulet hors salade', fits('tpl-salade', 'Poulet'), false);
eq('riz dans soupe', fits('tpl-soupe', 'Riz basmati'), true);
eq('pdt hors wok', fits('tpl-wok', 'Pommes de terre'), false);
eq('sel jamais', fits('tpl-soupe', 'Sel'), false);
// inconnu -> repli par rayon (suits)
eq('inconnu repli légumes', fits('tpl-soupe', 'Truc exotique inconnu zzq'), false);
console.log(fail ? fail + ' échec(s)' : 'OK — fridge-ideas');
process.exit(fail ? 1 : 0);
