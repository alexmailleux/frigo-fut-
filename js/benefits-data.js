/**
 * benefits-data.js — rubrique « Bienfaits » : les textes affichés sur la fiche recette.
 *
 * La base dit, pour chaque recette, QUELS bienfaits elle porte (colonne library_recipes.bienfaits,
 * remplie par le lot A8) : [{ k: 'potassium', p: 60, i: 'Pomme de terre' }, { k: 'fibres', g: 15 },
 * { k: 'ortie' }]. Ce fichier dit CE QU'ON ÉCRIT pour chaque clé `k`.
 *
 * Trois niveaux de preuve, jamais mélangés :
 *  - ue        : allégation autorisée dans l'UE pour un nutriment (règlement 432/2012) ;
 *  - repere    : repère nutritionnel de l'EFSA (les fibres n'ont pas ici d'allégation du 432/2012) ;
 *  - tradition : usage traditionnel reconnu par l'Agence européenne du médicament (EMA), sans
 *                preuve clinique, à des doses de tisane médicinale.
 * Précautions des plantes : monographies de l'EMA (camomille, menthe poivrée et tilleul revérifiés
 * le 26/12/2026). En cas de doute, la précaution la plus stricte est gardée.
 */

export const BENEFIT_LEVELS = {
  ue: 'Allégation autorisée dans l’UE',
  repere: 'Repère nutritionnel',
  tradition: 'Usage traditionnel, sans preuve clinique',
};

const UE = { label: 'Règlement (UE) 432/2012', url: 'https://eur-lex.europa.eu/eli/reg/2012/432' };
const ema = (path, label = 'Agence européenne du médicament') => ({ label, url: `https://www.ema.europa.eu/${path}` });

export const BENEFITS = {
  potassium: {
    level: 'ue', title: 'Potassium',
    text: 'Le potassium contribue au maintien d’une pression sanguine normale.',
    caution: 'À limiter en cas d’insuffisance rénale, sur avis médical.', source: UE,
  },
  magnesium: {
    level: 'ue', title: 'Magnésium',
    text: 'Le magnésium contribue à réduire la fatigue.', source: UE,
  },
  folates: {
    level: 'ue', title: 'Folates',
    text: 'Les folates contribuent à réduire la fatigue.', source: UE,
  },
  vitk: {
    level: 'ue', title: 'Vitamine K',
    text: 'La vitamine K contribue à une coagulation sanguine normale.',
    caution: 'Avec un traitement anticoagulant, demander l’avis du médecin.', source: UE,
  },
  vitc: {
    level: 'ue', title: 'Vitamine C',
    text: 'La vitamine C contribue au fonctionnement normal du système immunitaire.', source: UE,
  },
  fibres: {
    level: 'repere', title: 'Riche en fibres',
    text: 'Chez l’adulte, 25 g de fibres par jour suffisent à un transit normal.',
    source: { label: 'EFSA', url: 'https://www.efsa.europa.eu/en/press/news/nda100326' },
  },

  // Plantes. `ingredients` : la ligne de recette qui porte le bienfait (retirée = plus de bienfait).
  camomille: {
    level: 'tradition', title: 'Camomille', ingredients: ['Camomille séchée'],
    text: 'Ballonnements et petits spasmes digestifs.',
    caution: 'Pas avant 6 mois. À éviter en cas d’allergie aux astéracées (marguerite, arnica…).',
    source: ema('documents/herbal-monograph/final-european-union-herbal-monograph-matricaria-recutita-l-flos_en.pdf'),
  },
  melisse: {
    level: 'tradition', title: 'Mélisse', ingredients: ['Mélisse séchée'],
    text: 'Stress léger, aide au sommeil, petits troubles digestifs.',
    caution: 'Pas avant 12 ans, ni pendant la grossesse ou l’allaitement.',
    source: ema('en/medicines/herbal/melissae-folium'),
  },
  tilleul: {
    level: 'tradition', title: 'Tilleul', ingredients: ['Tilleul séché'],
    text: 'Symptômes légers de stress.',
    caution: 'Pas avant 12 ans, ni pendant la grossesse ou l’allaitement.',
    source: ema('en/medicines/herbal/tiliae-flos'),
  },
  menthe: {
    level: 'tradition', title: 'Menthe poivrée', ingredients: ['Menthe poivrée'],
    text: 'Digestion difficile et ballonnements.',
    caution: 'Pas avant 4 ans, ni pendant la grossesse ou l’allaitement. À éviter en cas de reflux ; prudence en cas de calculs biliaires.',
    source: ema('en/medicines/herbal/menthae-piperitae-folium'),
  },
  romarin: {
    level: 'tradition', title: 'Romarin', ingredients: ['Romarin'],
    text: 'Digestion difficile et petits spasmes.',
    caution: 'Pas avant 12 ans, ni pendant la grossesse ou l’allaitement, ni en cas de maladie du foie ou de la vésicule.',
    source: ema('en/medicines/herbal/rosmarini-folium'),
  },
  ortie: {
    level: 'tradition', title: 'Ortie (feuille)', ingredients: ['Ortie', 'Feuilles d\'ortie séchées'],
    text: 'Augmente le volume des urines ; petites douleurs articulaires.',
    caution: 'Pas avant 12 ans, ni pendant la grossesse ou l’allaitement, ni en cas de maladie grave du cœur ou des reins.',
    source: ema('en/documents/herbal-monograph/final-community-herbal-monograph-urtica-dioica-l-urtica-urens-l-folium_en.pdf'),
  },
  pissenlit_racine: {
    level: 'tradition', title: 'Pissenlit (racine)', ingredients: ['Racine de pissenlit séchée'],
    text: 'Petits troubles digestifs, manque d’appétit, augmente le volume des urines.',
    caution: 'Pas avant 12 ans, ni pendant la grossesse ou l’allaitement, ni en cas de calculs, de maladie du foie ou d’allergie aux astéracées.',
    source: ema('en/documents/herbal-monograph/final-european-union-herbal-monograph-taraxacum-officinale-fh-wigg-radix_en.pdf'),
  },
  pissenlit_feuille: {
    level: 'tradition', title: 'Pissenlit (feuille)', ingredients: ['Pissenlit'],
    text: 'Augmente le volume des urines.',
    caution: 'Pas avant 12 ans, ni pendant la grossesse ou l’allaitement, ni en cas d’allergie aux astéracées.',
    source: ema('documents/herbal-monograph/draft-community-herbal-monograph-taraxacum-officinale-weber-ex-wigg-folium_en.pdf',
      'Agence européenne du médicament (projet, non définitif)'),
  },
};
