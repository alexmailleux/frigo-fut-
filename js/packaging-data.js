/**
 * v0.7 — conditionnements et équivalences (table validée par Alex le 23/12/2026).
 *
 * base : unité dans laquelle l'app additionne et soustrait l'ingrédient.
 * to   : combien d'unités `base` vaut 1 unité donnée.
 * pack : ce qu'on achète (taille en unité `base`) ; absent = acheté au poids ou à la pièce.
 *
 * Sources : Delhaize (tailles), USDA (concentré, pesto), NIST (cs = 15 ml, cc = 5 ml),
 * Nubel et Aprifel (poids à la pièce), hoeveelxis.nl (source secondaire : courgette, poireau,
 * brocoli, chou-fleur, pomme de terre, ail), puis corrections d'Alex pour ses magasins.
 * Aucune dépendance : ce fichier est importé par ingredients-ref.js.
 */
const spoons = (cs) => ({ cs, cc: cs / 3 });
const grams = (label, qty, extra = {}) => ({ base: 'g', pack: { label, qty }, to: { [label]: qty, ...extra } });
const liquid = (label, qty, extra = spoons(15)) => ({ base: 'ml', pack: { label, qty }, to: { [label]: qty, ...extra } });
const dryPack = (qty) => ({ base: 'g', pack: { label: 'paquet', qty }, to: {} });
const herb = { base: 'g', pack: { label: 'barquette', qty: 20 }, to: { bouquet: 20 } };
const piece = (g) => ({ base: 'pièce', to: { g: 1 / g } });       // les recettes comptent en pièces
const weighed = (g) => ({ base: 'g', to: { 'pièce': g } });        // les recettes comptent en grammes

export const PACKAGING = {
  'Lait de coco': liquid('boîte', 400),
  'Crème liquide': liquid('brique', 200),
  'Crème fraîche': liquid('brique', 200),
  'Lait': { base: 'ml', pack: { label: 'brique', qty: 1000 }, to: spoons(15) },
  'Moutarde': liquid('pot', 300),
  'Concentré de tomate': grams('boîte', 70, spoons(16)),
  'Tomates concassées': grams('boîte', 500),
  'Tomates en cubes (conserve)': grams('boîte', 500),
  'Passata': { base: 'g', pack: { label: 'paquet', qty: 400 }, to: {} },
  'Pois chiches': grams('boîte', 400),
  'Maïs': grams('boîte', 285),
  'Haricots rouges': grams('boîte', 250),
  'Pesto': grams('pot', 190, spoons(16)),
  'Yaourt': grams('pot', 125),

  'Spaghetti': dryPack(500), 'Penne': dryPack(500), 'Rigatoni': dryPack(500), 'Linguine': dryPack(500),
  'Casarecce': dryPack(500), 'Conchiglie': dryPack(500), 'Farfalle': dryPack(500), 'Tagliatelle': dryPack(500),
  'Coquillette': dryPack(500), 'Macaroni': dryPack(500), 'Pâtes': dryPack(500),
  'Riz': dryPack(1000), 'Riz basmati': dryPack(1000), 'Riz jasmin': dryPack(1000), 'Riz long grain': dryPack(1000),
  'Riz rond': dryPack(500), 'Riz à risotto': dryPack(500),
  'Lentilles vertes': dryPack(500), 'Lentilles corail': dryPack(500), 'Semoule': dryPack(500),
  'Semoule complète': dryPack(500), 'Boulgour': dryPack(500), 'Quinoa': dryPack(500),
  'Couscous': dryPack(500), 'Couscous perlé': dryPack(500),

  'Basilic': herb, 'Coriandre': herb, 'Persil': herb, 'Persil plat': herb, 'Menthe': herb,
  'Aneth': herb, 'Ciboulette': herb,

  'Oignon': piece(115), 'Oignon rouge': piece(115), 'Carotte': piece(100), 'Tomate': piece(150),
  'Poivron': piece(185), 'Aubergine': piece(225), 'Courgette': piece(250), 'Poireau': piece(300),
  'Saumon': piece(180),
  'Brocoli': weighed(400), 'Chou-fleur': weighed(800), 'Pomme de terre': weighed(150),
  'Blanc de poulet': weighed(160), 'Cabillaud': weighed(175),
  'Ail': { base: 'gousse', to: { g: 1 / 5 } },
  'Saumon fumé': { base: 'g', to: { 'pièce': 30, tranche: 30 } },
  'Jambon': { base: 'tranche', to: { g: 1 / 35, 'pièce': 1 } },
  'Lard fumé': { base: 'g', to: { tranche: 15 } },
  'Cassonade': { base: 'g', to: { cs: 15, cc: 5 } }
};
