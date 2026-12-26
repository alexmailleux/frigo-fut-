/**
 * season-data.js — v0.8 : saisons belges des fruits et légumes (table validée par Alex le 24/12/2026).
 *
 * 12 caractères = janvier à décembre : R = récolte, C = conservation, . = hors saison.
 * Un mois est de saison si l'une des deux sources le dit :
 *  - Bruxelles Environnement : https://environnement.brussels/sites/default/files/calendrier_saison_fr_def_part_fr.pdf
 *  - APAQ-W, édition 2020 : https://www.apaqw.be/sites/default/files/uploads/Bibliotheque/calfrulegwal0623.pdf
 * Les clés sont des noms du référentiel d'ingrédients. Ce qui n'est pas dans la table (imports,
 * herbes, conserves…) ne compte ni pour ni contre.
 */

export const SEASON = {
  // légumes (« Céleri » = céleri-rave)
  'Poireau': 'RRRR..RRRRRR',
  'Tomate': '......RRRR..',
  'Tomate cerise': '......RRRR..',
  'Tomate roma': '......RRRR..',
  'Concombre': '......RRRR..',
  'Poivron': '......RRRR..',
  'Poivron rouge': '......RRRR..',
  'Poivron pointu': '......RRRR..',
  'Courgette': '.....RRRRR..',
  'Aubergine': '......RRRR..',
  'Haricots verts': '......RRRR..',
  'Haricots plats': '......RRRR..',
  'Petit pois': '....RRRR....',
  'Fenouil': '.....RRRRRR.',
  'Brocoli': '....RRRRRRR.',
  'Brocoli bimi': '....RRRRRRR.',
  'Chou-fleur': '..RRRRRRRRR.',
  'Chou blanc': 'CCC....RRRRR',
  'Chou': 'CCC....RRRRR',
  'Chou rouge': 'CCC....RRRRR',
  'Chou chinois': '....RRRRRRR.',
  'Chou kale': 'RRR....RRRRR',
  'Chou pointu': '.....RRRRRR.',
  'Chou de Bruxelles': 'RRR.....RRRR',
  'Pak-choï': '....RRRRRR..',
  'Céleri-branche': 'CCC.RRRRRRRC',
  'Céleri': 'CCC.....RRCC',
  'Butternut': '........RRCR',
  'Potimarron': 'CCCC...RRRCC',
  'Citrouille': 'CCCC...RRRCC',
  'Courge spaghetti': 'CCCC...RRRCC',
  'Patate douce': 'RR......RRRR',
  'Navet': 'CCCRRRRRRCCC',
  'Panais': 'CCC.....RRCC',
  'Betterave': 'CCC..RRRRRCR',
  'Endive': 'RRRR......RR',
  'Épinards': 'RRRRRRRRRRRR',
  'Blette': '...RRRRRRRRR',
  'Asperge': '...RRR......',
  'Artichaut': '......RRRR..',
  'Radis': 'RRRRRRRRRRRR',
  'Rutabaga': 'CCC.....RRRC',
  'Salsifis': 'RRR......RRR',
  'Topinambour': 'RRR......RRR',
  'Salade verte': '..RRRRRRRRRR',
  'Little gem': '..RRRRRRRRRR',
  'Mesclun': '..RRRRRRRRRR',
  'Mâche': 'RRRR.....RRR',
  'Roquette': '.RRRRRRRRRR.',
  'Cresson': 'RRRRRRRRRRRR',
  // légumes oubliés du lot A8 (« Chou de Milan » = chou vert / de Savoie)
  'Radis noir': 'CCC.....RRRC',
  'Chou-rave': '....RRRRRRRC',
  'Chou de Milan': 'RRR....RRRRR',
  'Pâtisson': '......RRRRRR',
  'Persil tubéreux': 'RRR.....RRRR',
  'Cerfeuil tubéreux': '.........RR.',
  'Pourpier': '.....RRRR...',
  'Claytone': 'RRRR.....RRR',
  // fruits
  'Rhubarbe': '...RRRR.....',
  'Cassis': '.....RR.....',
  'Groseille': '.....RR.....',
  'Mûre': '......RR....',
  'Coing': '........RR..',
  'Châtaigne': 'CC......RRRC',
  'Pomme': 'CCCCC..RRRCC',
  'Poire': 'CCCC...RRRCC',
  'Fraise': '....RRRRR...',
  'Framboise': '.....RRRRR..',
  'Cerise': '.....RR.....',
  'Myrtille': '......RR....',
  'Prune': '.......RRR..',
  'Raisin': '.......RRR..',
  'Melon': '......RRRR..',
  'Abricot': '......RRR...',
};

// Disponibles (presque) toute l'année : ils ne disent rien de la saison (choix d'Alex, 24/12/2026).
export const YEAR_ROUND = [
  'Oignon', 'Oignon rouge', 'Oignon blanc', 'Ail', 'Échalote', 'Carotte', 'Carotte jaune', 'Pomme de terre', 'Pommes de terre grenailles', 'Champignon', 'Champignon de Paris', 'Champignon portobello'
];
