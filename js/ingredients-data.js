/* GÉNÉRÉ — référentiel v0.5.2, puis décisions v0.5.3 d'Alex (scripts/apply-verif-v053.mjs, 29/11/2026).
 * Ne pas éditer à la main : corriger dans une feuille de validation puis régénérer.
 * Retouches à la main validées par Alex le 24/12/2026 : Origan en épice, Guanciale, Pecorino romano,
 * Tortelloni ricotta-épinards de nouveau proposé ; les 27 ingrédients du lot A8 (rubrique
 * « Bienfaits »). Le script de la v0.5.3 ne les contient pas. */

export const TYPE_RAYON = {
  "aromate": "Fruits & légumes",
  "cereale": "Épicerie & féculents",
  "charcuterie": "Viandes & poissons",
  "conserve": "Épicerie & féculents",
  "epice": "Épicerie & féculents",
  "fromage": "Produits laitiers & œufs",
  "fruit": "Fruits & légumes",
  "fruit_coque": "Épicerie & féculents",
  "lait_creme": "Produits laitiers & œufs",
  "legume": "Fruits & légumes",
  "legumineuse": "Épicerie & féculents",
  "liquide": "Épicerie & féculents",
  "matiere_grasse": "Épicerie & féculents",
  "oeuf": "Produits laitiers & œufs",
  "pain": "Épicerie & féculents",
  "poisson": "Viandes & poissons",
  "proteine_vege": "Autres",
  "salade": "Fruits & légumes",
  "sauce": "Épicerie & féculents",
  "sucre": "Épicerie & féculents",
  "tubercule": "Fruits & légumes",
  "viande": "Viandes & poissons"
};

/** [nom canonique, type, basique(0/1), unités autorisées (1 à 3, la 1re = défaut), alias] */
export const INGREDIENTS = [
  ["Ail", "aromate", 0, ["gousse", "g"], ["Ail haché", "Ail réduit en purée", "Ail émincé", "Gousse d'ail", "Gousse d'ail pilée", "Gousses d'ail", "Gousses d'ail écrasées", "ail écrasé", "gousses d'ail hachées"]],
  ["Aneth", "aromate", 0, ["bouquet", "g"], ["Aneth frais"]],
  ["Basilic", "aromate", 0, ["bouquet", "g"], ["Basilic frais", "basilic", "basilic (thaï si possible)", "basilique"]],
  ["Basilic thaï", "aromate", 0, ["bouquet", "g"], ["Basilic thaï frais"]],
  ["Cerfeuil", "aromate", 0, ["bouquet", "g"], []],
  ["Ciboule", "aromate", 0, ["bouquet", "g"], ["ciboule hachée finement"]],
  ["Ciboulette", "aromate", 0, ["bouquet", "g"], ["Ciboulette fraîche"]],
  ["Citronnelle", "aromate", 0, ["pièce", "branche"], ["Citronnelle fraîche", "citronnelle"]],
  ["Coriandre", "aromate", 0, ["bouquet", "g", "cc"], ["Coriandre fraîche", "coriandre fraîche (feuilles)", "coriandre fraîche avec tiges et racines", "feuilles de coriandre hachées", "Coriandre en poudre", "Coriandre moulue"]],
  ["Estragon", "aromate", 0, ["bouquet", "g"], []],
  ["Galanga", "aromate", 0, ["bouquet", "g"], []],
  ["Gingembre", "aromate", 0, ["g", "pièce", "cc"], ["Gingembre frais", "Gingembre frais haché", "gingembre frais râpé ou jus de gingembre", "gingembre ou galanga"]],
  ["Menthe", "aromate", 0, ["bouquet", "g"], ["Menthe fraîche"]],
  ["Oignon", "aromate", 0, ["pièce", "g"], ["Oignon coupé en tranches fines", "Oignon jaune", "Oignon émincé", "Oignons", "Oignons hachés", "oignons moyens hachés", "oignons moyens émincés"]],
  ["Oignon blanc", "aromate", 0, ["pièce", "g"], []],
  ["Oignon nouveau", "aromate", 0, ["bouquet", "pièce"], ["oignons nouveaux", "oignons verts tendres coupés très finement"]],
  ["Oignon rouge", "aromate", 0, ["pièce", "g"], []],
  ["Oignon vert", "aromate", 0, ["bouquet", "g"], ["cébette"]],
  ["Origan", "epice", 0, ["cc", "g", "bouquet"], ["Origan séché"]],
  ["Persil", "aromate", 0, ["bouquet", "g", "cc"], ["Persil haché à la main", "persil plat", "persil pour décorer", "Persil séché"]],
  ["Piment", "aromate", 0, ["pièce", "g"], ["petit piment"]],
  ["Romarin", "aromate", 0, ["branche", "bouquet", "cc"], ["Romarin séché"]],
  ["Sauge", "aromate", 0, ["bouquet", "g"], []],
  ["Thym", "aromate", 0, ["branche", "bouquet", "cc"], ["Thym séché"]],
  ["Échalote", "aromate", 0, ["pièce", "g"], ["échalotes", "échalotes (thaï si possible)"]],
  ["Boulgour", "cereale", 0, ["g"], ["Boulgour haché fin"]],
  ["Coquillette", "cereale", 0, ["g"], ["coquillettes"]],
  ["Couscous", "cereale", 0, ["g"], ["semoule de couscous grain moyen"]],
  ["Farfalle", "cereale", 0, ["g"], []],
  ["Feuilles de raviolis", "cereale", 0, ["g"], ["Feuillets à raviolis chinois"]],
  ["Flocons d'avoine", "cereale", 0, ["g"], ["avoine"]],
  ["Fusilli", "cereale", 0, ["g"], []],
  ["Gnocchi", "cereale", 0, ["g"], ["gnocchis"]],
  ["Macaroni", "cereale", 0, ["g"], ["macaronis"]],
  ["Millet", "cereale", 0, ["g"], []],
  ["Nouilles", "cereale", 0, ["g"], []],
  ["Nouilles de blé", "cereale", 0, ["g"], ["ramen (ou nouilles de blé chinoises)"]],
  ["Nouilles de riz", "cereale", 0, ["g"], ["Nouilles de riz fraîches"]],
  ["Nouilles udon", "cereale", 0, ["g"], ["Nouilles udon fraîches"]],
  ["Orge perlé", "cereale", 0, ["g"], ["orge"]],
  ["Polenta", "cereale", 0, ["g"], []],
  ["Pâtes", "cereale", 0, ["g"], ["pates", "pattes", "pâte"]],
  ["Feuilles de lasagne", "cereale", 0, ["g"], ["Pâtes à lasagnes", "Lasagne", "lasagnes", "feuilles de lasagnes"]],
  ["Quinoa", "cereale", 0, ["g"], []],
  ["Riz", "cereale", 0, ["g"], []],
  ["Riz de chou-fleur", "cereale", 0, ["g"], []],
  ["Sarrasin", "cereale", 0, ["g"], []],
  ["Semoule", "cereale", 0, ["g"], []],
  ["Spaghetti", "cereale", 0, ["g"], ["spagetti", "spaghettis"]],
  ["Tagliatelle", "cereale", 0, ["g"], ["tagliatelles"]],
  ["Torsade", "cereale", 0, ["g"], ["torsades"]],
  ["Tortelloni ricotta-épinards", "cereale", 0, ["g"], []],
  ["Bacon", "charcuterie", 0, ["g", "pièce", "tranche"], ["Tranches de bacon"]],
  ["Boudin", "charcuterie", 0, ["g", "pièce", "tranche"], []],
  ["Chipolata", "charcuterie", 0, ["g", "pièce", "tranche"], ["chipolatas"]],
  ["Chorizo", "charcuterie", 0, ["g", "pièce", "tranche"], []],
  ["Guanciale", "charcuterie", 0, ["g"], []],
  ["Jambon", "charcuterie", 0, ["tranche", "g", "pièce"], ["Dés de jambon", "Tranches de jambon blanc", "jambon", "Jambon blanc"]],
  ["Lard fumé", "charcuterie", 0, ["g", "pièce", "tranche"], ["Lard fumé entier", "Tranche de lard", "lard fumé"]],
  ["Lardons", "charcuterie", 0, ["g"], ["Lardons fumés"]],
  ["Merguez", "charcuterie", 0, ["pièce"], []],
  ["Palette", "charcuterie", 0, ["g", "pièce", "tranche"], ["palette"]],
  ["Pancetta", "charcuterie", 0, ["g", "pièce", "tranche"], []],
  ["Saucisse", "charcuterie", 0, ["pièce"], ["Saucisses"]],
  ["Saucisse chinoise", "charcuterie", 0, ["g", "pièce", "tranche"], ["saucisse chinoise coupée en rondelles"]],
  ["Saucisse de Strasbourg", "charcuterie", 0, ["g", "pièce", "tranche"], ["saucisses de Strasbourg"]],
  ["Saucisse de porc", "charcuterie", 0, ["g", "pièce", "tranche"], ["Saucisse de porc aux épices", "Saucisse de porc, marjolaine et ail", "Saucisses de porc à la tomate et au romarin"]],
  ["Saucisse de poulet", "charcuterie", 0, ["g", "pièce", "tranche"], ["Saucisses de poulet assaisonnées"]],
  ["Saucisson", "charcuterie", 0, ["g", "pièce", "tranche"], []],
  ["Concentré de tomate", "conserve", 0, ["cs", "boîte"], ["Concentré de tomates", "Pâte de tomate"]],
  ["Cornichon", "conserve", 0, ["boîte", "g"], ["Cornichons"]],
  ["Cœurs d'artichaut", "conserve", 0, ["boîte", "g"], []],
  ["Haricots rouges en boîte", "conserve", 0, ["boîte", "g"], []],
  ["Lait de coco", "conserve", 0, ["ml", "boîte"], ["lait de coco (pour la pâte)", "Lait de coco en boîte"]],
  ["Maïs", "conserve", 0, ["boîte", "g"], ["Maïs en conserve", "Maïs doux"]],
  ["Olive", "conserve", 0, ["boîte", "g"], ["Olives vertes"]],
  ["Passata", "conserve", 0, ["ml", "boîte", "g"], ["Passata de tomate"]],
  ["Pois chiches en boîte", "conserve", 0, ["boîte", "g"], []],
  ["Poivrons grillés", "conserve", 0, ["boîte", "g"], []],
  ["Purée", "conserve", 0, ["boîte", "g"], []],
  ["Thon en boîte", "conserve", 0, ["boîte", "g"], ["thon boite", "thon en conserve"]],
  ["Thon à l'huile", "conserve", 0, ["boîte", "g"], []],
  ["Tomates pelées", "conserve", 0, ["boîte", "g"], ["tomate pelée", "tomates en boîte"]],
  ["Ail en poudre", "epice", 1, ["cc", "cs", "pincée"], ["Ail semoule"]],
  ["Badiane", "epice", 0, ["cc", "cs", "pincée"], ["Étoile de badiane"]],
  ["Bicarbonate", "epice", 0, ["cc", "cs", "pincée"], ["bicarbonate de soude"]],
  ["Bouillon de bœuf", "epice", 1, ["cube", "ml"], ["Bouillon de bœuf à faible teneur en sel", "Cube de bouillon de bœuf", "Cube de bouillon de bœuf à faible teneur en sel", "Cubes de bouillon de bœuf"]],
  ["Bouillon de légumes", "epice", 1, ["cube", "ml"], ["Bouillon de champignons ou de légumes", "Bouillon de légumes à faible teneur en sel", "Bouillon de poisson ou de légumes", "Cube de bouillon de légumes", "Cube de bouillon de légumes à faible teneur en sel"]],
  ["Bouillon de poisson", "epice", 1, ["cc", "cs", "pincée"], ["fumet de poisson"]],
  ["Bouillon de volaille", "epice", 1, ["cube", "ml"], ["Bouillon de poule", "Bouillon de poulet à faible teneur en sel", "bouillon de poule en poudre", "cubes de bouillon de poule"]],
  ["Bouquet garni", "epice", 0, ["bouquet", "pièce"], ["bouquet garni (thym, laurier, persil)"]],
  ["Cannelle", "epice", 1, ["cc", "cs", "pincée"], ["Bâtons de cannelle", "cannelle en poudre"]],
  ["Cardamome", "epice", 1, ["cc", "cs", "pincée"], []],
  ["Chapelure", "epice", 0, ["cc", "cs", "pincée"], []],
  ["Clou de girofle", "epice", 1, ["cc", "cs", "pincée"], ["clous de girofle", "clous de girofle écrasés"]],
  ["Cumin", "epice", 1, ["cc", "cs", "pincée"], ["Cumin en poudre", "cumin"]],
  ["Curcuma", "epice", 1, ["cc", "cs", "pincée"], ["Curcuma en poudre", "curcuma"]],
  ["Curry", "epice", 1, ["cc", "cs", "sachet"], ["Curry doux en poudre", "Curry en poudre"]],
  ["Farine", "epice", 1, ["g", "cs"], ["Farine type 55", "farine tamisée"]],
  ["Furikake", "epice", 0, ["sachet", "cc", "cs"], []],
  ["Fécule", "epice", 1, ["cc", "cs", "pincée"], []],
  ["Garam masala", "epice", 0, ["sachet", "cc", "cs"], []],
  ["Genièvre", "epice", 0, ["cc", "cs", "pincée"], ["grains de genièvre"]],
  ["Gingembre moulu", "epice", 1, ["cc", "cs", "pincée"], ["Gingembre en poudre"]],
  ["Glutamate", "epice", 0, ["cc", "cs", "pincée"], []],
  ["Gomasio", "epice", 0, ["sachet", "cc", "cs"], ["Gomasio aux fines herbes"]],
  ["Herbes de Provence", "epice", 1, ["cc", "cs", "pincée"], []],
  ["Laurier", "epice", 1, ["feuille", "pièce"], ["Feuille de laurier", "laurier frais"]],
  ["Levure", "epice", 1, ["g", "sachet"], ["Levure de boulanger (en cube)", "levure"]],
  ["Levure chimique", "epice", 1, ["cc", "cs", "pincée"], []],
  ["Muscade", "epice", 1, ["cc", "cs", "pincée"], ["Noix de muscade"]],
  ["Mélange 5 épices", "epice", 1, ["sachet", "cc", "cs"], []],
  ["Paprika", "epice", 1, ["cc", "cs", "pincée"], ["Paprika en poudre"]],
  ["Paprika fumé", "epice", 0, ["cc", "cs", "pincée"], ["Paprika fumé en poudre"]],
  ["Piment d'Espelette", "epice", 1, ["cc", "cs", "pincée"], ["Piment d'Espelette, paprika ou cumin"]],
  ["Piment de Cayenne", "epice", 1, ["cc", "cs", "pincée"], ["cayenne"]],
  ["Piment en poudre", "epice", 1, ["cc", "cs", "pincée"], ["chili en poudre", "piment en poudre"]],
  ["Poivre", "epice", 1, ["pincée", "cc"], ["Poivre noir"]],
  ["Ras el hanout", "epice", 1, ["sachet", "cc", "cs"], []],
  ["Safran", "epice", 0, ["cc", "cs", "pincée"], ["Safran jaune"]],
  ["Sel", "epice", 1, ["pincée", "cc"], ["Sel de Guérande"]],
  ["Sumac", "epice", 0, ["cc", "cs", "pincée"], []],
  ["Tandoori masala", "epice", 0, ["sachet", "cc", "cs"], ["tandoori masala"]],
  ["Vanille", "epice", 0, ["cc"], ["extrait de vanille"]],
  ["Za'atar", "epice", 0, ["sachet", "cc", "cs"], ["Zaatar"]],
  ["Épices africaines", "epice", 0, ["sachet", "cc", "cs"], ["Mélange d'épices africaines", "Mélange d’épices africaines"]],
  ["Épices coréennes", "epice", 0, ["sachet", "cc", "cs"], ["Mélange d'épices coréennes", "Mélange d’épices coréennes"]],
  ["Épices du Moyen-Orient", "epice", 0, ["sachet", "cc", "cs"], ["Mélange d'épices du Moyen-Orient"]],
  ["Épices italiennes", "epice", 0, ["sachet", "cc", "cs"], []],
  ["Épices mexicaines", "epice", 0, ["sachet", "cc", "cs"], []],
  ["Épices pili-pili", "epice", 0, ["sachet", "cc", "cs"], []],
  ["Épices pour BBQ", "epice", 0, ["sachet", "cc", "cs"], []],
  ["Épices pour viande hachée", "epice", 0, ["sachet", "cc", "cs"], ["Mélange belge d'épices pour viande hachée"]],
  ["Épices péruviennes", "epice", 0, ["sachet", "cc", "cs"], ["Mélange d'épices péruviennes", "Mélange d’épices péruviennes"]],
  ["Épices siciliennes", "epice", 0, ["sachet", "cc", "cs"], ["Mélange d’épices siciliennes"]],
  ["Épices à couscous", "epice", 0, ["sachet", "cc", "cs"], []],
  ["Brie", "fromage", 0, ["g", "tranche"], ["Brie de Meaux"]],
  ["Camembert", "fromage", 0, ["g", "tranche"], []],
  ["Cheddar", "fromage", 0, ["g", "tranche"], ["Cheddar râpé"]],
  ["Comté", "fromage", 0, ["g", "tranche"], ["comte"]],
  ["Cream cheese", "fromage", 0, ["g", "tranche"], ["philadelphia"]],
  ["Emmental", "fromage", 0, ["g", "tranche"], ["emmental râpé"]],
  ["Fromage d'abbaye", "fromage", 0, ["g", "tranche"], []],
  ["Feta", "fromage", 0, ["g", "tranche"], []],
  ["Fromage bleu", "fromage", 0, ["g", "tranche"], ["Dés de fromage bleu"]],
  ["Fromage de chèvre", "fromage", 0, ["g", "tranche"], ["chevre", "chèvre"]],
  ["Fromage frais", "fromage", 0, ["g", "tranche"], []],
  ["Fromage râpé", "fromage", 0, ["g", "tranche"], ["Fromage italien râpé", "fromage rapé"]],
  ["Fromage à tartiner", "fromage", 0, ["g", "tranche"], ["boursin"]],
  ["Gouda", "fromage", 0, ["g", "tranche"], ["Gouda râpé"]],
  ["Gruyère", "fromage", 0, ["g", "tranche"], ["Gruyère râpé"]],
  ["Mascarpone", "fromage", 0, ["g", "tranche"], []],
  ["Mozzarella", "fromage", 0, ["g", "tranche"], ["Mozzarella râpée", "boule de mozzarella", "mozzarella fraîche"]],
  ["Parmesan", "fromage", 0, ["g", "tranche"], ["Parmesan en copeaux", "Parmesan râpé", "Parmigiano Reggiano AOP"]],
  ["Pecorino romano", "fromage", 0, ["g"], ["Pecorino"]],
  ["Raclette", "fromage", 0, ["g", "tranche"], ["fromage à raclette"]],
  ["Reblochon", "fromage", 0, ["g", "tranche"], []],
  ["Ricotta", "fromage", 0, ["g", "tranche"], []],
  ["Roquefort", "fromage", 0, ["g", "tranche"], []],
  ["Toastinette", "fromage", 0, ["g", "tranche"], ["Toastinettes", "Tranches de toastinettes"]],
  ["Abricot", "fruit", 0, ["pièce", "g"], []],
  ["Ananas", "fruit", 0, ["pièce", "g"], []],
  ["Banane", "fruit", 0, ["pièce", "g"], []],
  ["Cerise", "fruit", 0, ["pièce", "g"], []],
  ["Citron", "fruit", 0, ["pièce"], ["Citrons", "Jus de citron"]],
  ["Citron vert", "fruit", 0, ["pièce"], ["jus de citron vert"]],
  ["Clémentine", "fruit", 0, ["pièce", "g"], []],
  ["Datte", "fruit", 0, ["pièce", "g"], ["Morceaux de dattes séchées"]],
  ["Figue", "fruit", 0, ["pièce", "g"], []],
  ["Fraise", "fruit", 0, ["pièce", "g"], ["fraises"]],
  ["Framboise", "fruit", 0, ["pièce", "g"], ["framboises"]],
  ["Kiwi", "fruit", 0, ["pièce", "g"], []],
  ["Mangue", "fruit", 0, ["pièce", "g"], []],
  ["Melon", "fruit", 0, ["pièce", "g"], []],
  ["Myrtille", "fruit", 0, ["pièce", "g"], ["myrtilles"]],
  ["Nectarine", "fruit", 0, ["pièce", "g"], []],
  ["Orange", "fruit", 0, ["pièce", "g"], []],
  ["Pamplemousse", "fruit", 0, ["pièce", "g"], []],
  ["Pastèque", "fruit", 0, ["pièce", "g"], []],
  ["Poire", "fruit", 0, ["pièce", "g"], []],
  ["Pomme", "fruit", 0, ["pièce", "g"], []],
  ["Prune", "fruit", 0, ["pièce", "g"], []],
  ["Pêche", "fruit", 0, ["pièce", "g"], ["peche"]],
  ["Raisin", "fruit", 0, ["pièce", "g"], []],
  ["Amande", "fruit_coque", 0, ["g", "cs"], ["Amandes grillées et salées"]],
  ["Amandes en poudre", "fruit_coque", 0, ["g", "cs"], ["poudre d'amande"]],
  ["Cacahuète", "fruit_coque", 0, ["g", "cs"], ["Arachides", "Cacahuètes non salées", "Cacahuètes salées", "arachides émincées"]],
  ["Graines de chia", "fruit_coque", 0, ["g", "cs"], ["chia"]],
  ["Graines de courge", "fruit_coque", 0, ["g", "cs"], []],
  ["Graines de fenouil", "fruit_coque", 0, ["g", "cs"], ["Graines de fenouil moulues"]],
  ["Graines de lin", "fruit_coque", 0, ["g", "cs"], []],
  ["Graines de sésame", "fruit_coque", 0, ["g", "cs"], ["sésame"]],
  ["Graines de tournesol", "fruit_coque", 0, ["g", "cs"], []],
  ["Noisette", "fruit_coque", 0, ["g", "cs"], ["noisettes"]],
  ["Noix", "fruit_coque", 0, ["g", "cs"], ["Noix concassées"]],
  ["Noix de cajou", "fruit_coque", 0, ["g", "cs"], ["Noix de cajou concassées", "noix de cajou mixées finement"]],
  ["Noix de coco", "fruit_coque", 0, ["g", "cs"], ["Noix de coco râpée"]],
  ["Noix de pécan", "fruit_coque", 0, ["g", "cs"], ["Noix de pécan concassées"]],
  ["Pignon de pin", "fruit_coque", 0, ["g", "cs"], ["Pignons de pin"]],
  ["Pistache", "fruit_coque", 0, ["g", "cs"], ["Pistaches"]],
  ["Raisin sec", "fruit_coque", 0, ["g", "cs"], ["Raisins secs"]],
  ["Beurre", "lait_creme", 1, ["g", "cs"], ["Beurre (pour la béchamel)", "Beurre fondu"]],
  ["Crème aigre", "lait_creme", 0, ["ml", "cs"], ["Crème aigre bio"]],
  ["Crème fraîche", "lait_creme", 0, ["cs", "ml"], ["Crème fraîche légère", "Crème fraîche épaisse", "crème fraîche fouettée", "crème épaisse"]],
  ["Crème liquide", "lait_creme", 0, ["ml", "cs", "g"], ["Crème"]],
  ["Fromage blanc", "lait_creme", 0, ["ml", "cs"], []],
  ["Labné", "lait_creme", 0, ["ml", "cs", "g"], ["Lebné"]],
  ["Lait", "lait_creme", 0, ["ml"], []],
  ["Lait d'avoine", "lait_creme", 0, ["ml", "cs"], []],
  ["Skyr", "lait_creme", 0, ["ml", "cs"], []],
  ["Yaourt", "lait_creme", 0, ["pot", "g"], ["Yaourt entier bio", "pots de yaourt type bulgare", "yahourt", "yaourt nature", "yoghourt", "yogourt"]],
  ["Artichaut", "legume", 0, ["pièce", "g"], []],
  ["Asperge", "legume", 0, ["pièce", "g"], []],
  ["Aubergine", "legume", 0, ["pièce", "g"], ["Aubergines", "aubergines moyennes"]],
  ["Avocat", "legume", 0, ["pièce", "g"], []],
  ["Betterave", "legume", 0, ["pièce", "g"], ["Betteraves rouges cuites"]],
  ["Blette", "legume", 0, ["pièce", "g"], ["bette", "blettes"]],
  ["Brocoli", "legume", 0, ["pièce", "g"], []],
  ["Butternut", "legume", 0, ["pièce", "g"], ["courge butternut"]],
  ["Carotte", "legume", 0, ["pièce", "g"], ["Carottes", "Rondelles de carotte"]],
  ["Champignon", "legume", 0, ["g", "boîte"], ["Champignons", "Champignons coupés", "Champignons grillés (ou autres légumes)", "champi", "champis"]],
  ["Champignon portobello", "legume", 0, ["pièce", "g"], ["Portobello"]],
  ["Chou", "legume", 0, ["pièce", "g"], ["Feuilles de chou"]],
  ["Chou blanc", "legume", 0, ["pièce", "g"], ["chou blanc"]],
  ["Chou chinois", "legume", 0, ["pièce", "g"], ["chou chinois"]],
  ["Chou de Bruxelles", "legume", 0, ["pièce", "g"], ["choux de bruxelles"]],
  ["Chou kale", "legume", 0, ["pièce", "g"], ["kale"]],
  ["Chou pointu", "legume", 0, ["pièce", "g"], ["Chou pointu émincé"]],
  ["Chou rouge", "legume", 0, ["pièce", "g"], []],
  ["Chou-fleur", "legume", 0, ["pièce", "g"], []],
  ["Choucroute", "legume", 0, ["pièce", "g"], ["choucroute"]],
  ["Citrouille", "legume", 0, ["pièce", "g"], ["potiron"]],
  ["Concombre", "legume", 0, ["pièce", "g"], ["Mini-concombre"]],
  ["Courge spaghetti", "legume", 0, ["pièce", "g"], ["courge spaghetti"]],
  ["Courgette", "legume", 0, ["pièce", "g"], ["Courgettes", "zucchini"]],
  ["Céleri", "legume", 0, ["pièce", "g"], ["céleri"]],
  ["Endive", "legume", 0, ["pièce", "g"], ["endives"]],
  ["Fenouil", "legume", 0, ["pièce", "g"], []],
  ["Fèves", "legume", 0, ["pièce", "g"], ["fève"]],
  ["Haricots verts", "legume", 0, ["pièce", "g"], ["Haricots verts coupés"]],
  ["Navet", "legume", 0, ["pièce", "g"], ["Navets", "raves ou navets"]],
  ["Pak-choï", "legume", 0, ["pièce", "g"], []],
  ["Panais", "legume", 0, ["pièce", "g"], []],
  ["Petit pois", "legume", 0, ["pièce", "g"], ["petipois", "petits pois"]],
  ["Poireau", "legume", 0, ["pièce", "g"], ["poireaux"]],
  ["Poivron", "legume", 0, ["pièce", "g"], ["Poivrons"]],
  ["Potimarron", "legume", 0, ["pièce", "g"], ["Dés de potimarron"]],
  ["Radis", "legume", 0, ["pièce", "g"], []],
  ["Rutabaga", "legume", 0, ["pièce", "g"], []],
  ["Salsifis", "legume", 0, ["pièce", "g"], []],
  ["Tomate", "legume", 0, ["pièce", "g"], ["Tomates", "Tomates coupées en morceaux", "Tomates fraîches ou pelées", "tomates moyennes mixées"]],
  ["Épinards", "legume", 0, ["pièce", "g"], []],
  ["Fèves de soja", "legumineuse", 0, ["g", "boîte"], ["Soja frais"]],
  ["Germes de soja", "legumineuse", 0, ["g", "boîte"], []],
  ["Haricot blanc", "legumineuse", 0, ["g", "boîte"], ["coco blanc", "haricots blancs"]],
  ["Haricots rouges", "legumineuse", 0, ["g", "boîte"], ["haricots rouges égouttés"]],
  ["Lentilles", "legumineuse", 0, ["g", "boîte"], ["lentille"]],
  ["Lentilles corail", "legumineuse", 0, ["g", "boîte"], ["Lentilles rouges fendues"]],
  ["Lentilles vertes", "legumineuse", 0, ["g", "boîte"], []],
  ["Pois cassés", "legumineuse", 0, ["g", "boîte"], []],
  ["Pois chiches", "legumineuse", 0, ["g", "boîte", "sachet"], ["pois chiche"]],
  ["Bière", "liquide", 0, ["ml", "l"], ["Bière brune"]],
  ["Eau", "liquide", 1, ["ml", "l", "cs"], ["Eau bouillante", "Eau froide", "Eau pour la sauce"]],
  ["Eau de rose", "liquide", 0, ["ml", "l"], []],
  ["Jus d'orange", "liquide", 0, ["ml", "l"], ["jus d'orange"]],
  ["Rhum", "liquide", 0, ["ml", "l"], ["Rhum ou Grand Marnier"]],
  ["Saké", "liquide", 0, ["ml", "l"], []],
  ["Vin blanc", "liquide", 0, ["ml", "l"], ["riesling"]],
  ["Vin rouge", "liquide", 0, ["ml", "l"], []],
  ["Ghee", "matiere_grasse", 0, ["cs", "ml", "g"], ["beurre clarifié (ghee)"]],
  ["Huile", "matiere_grasse", 1, ["cs", "ml"], ["Huile pour graisser"]],
  ["Huile d'olive", "matiere_grasse", 1, ["cs", "ml"], ["Huile d'olive extra vierge", "Huile d'olive extra-vierge", "Huile d'olive vierge", "Huile d'olive vierge extra"]],
  ["Huile de coco", "matiere_grasse", 0, ["cs", "ml", "g"], []],
  ["Huile de colza", "matiere_grasse", 1, ["cs", "ml", "g"], ["huile végétale de colza"]],
  ["Margarine", "matiere_grasse", 0, ["g", "cs"], ["Beurre végétal"]],
  ["Saindoux", "matiere_grasse", 0, ["cs", "ml", "g"], ["saindoux"]],
  ["Œuf", "oeuf", 0, ["pièce"], ["Jaune d'œuf", "oeuf", "oeufs", "Œuf (facultatif)", "Œufs", "Œufs durs", "œufs", "œufs battus", "œufs durs coupés en dés"]],
  ["Baguette", "pain", 0, ["pièce", "tranche"], ["Demi-baguette"]],
  ["Biscotte", "pain", 0, ["pièce", "tranche"], ["Biscottes"]],
  ["Ciabatta", "pain", 0, ["pièce", "tranche"], ["Ciabatta complète"]],
  ["Croûtons", "pain", 0, ["pièce", "tranche"], ["croutons"]],
  ["Galette de blé", "pain", 0, ["pièce", "tranche"], []],
  ["Nem", "pain", 0, ["pièce", "tranche"], ["Nems"]],
  ["Pain d'épices", "pain", 0, ["pièce", "tranche"], ["Tranches de pain d'épices"]],
  ["Pain de campagne", "pain", 0, ["pièce", "tranche"], ["Pain de campagne non tranché"]],
  ["Pain de mie", "pain", 0, ["pièce", "tranche"], []],
  ["Pain naan", "pain", 0, ["pièce", "tranche"], []],
  ["Pain pita", "pain", 0, ["pièce"], ["Mini-pains pita", "Pain libanais complet", "Pita"]],
  ["Pain à burger", "pain", 0, ["pièce", "tranche"], ["Pain à burger aux graines de sésame", "Pains pour hamburger", "Petit pain aux graines de pavot"]],
  ["Pâte brisée", "pain", 0, ["pièce", "tranche"], []],
  ["Pâte feuilletée", "pain", 0, ["pièce", "tranche"], []],
  ["Pâte à pizza", "pain", 0, ["pièce", "tranche"], []],
  ["Tortilla", "pain", 0, ["pièce"], ["Mini-tortilla au blé complet", "Tortillas"]],
  ["Wrap", "pain", 0, ["pièce", "tranche"], ["wraps"]],
  ["Bar", "poisson", 0, ["g", "pièce"], ["loup"]],
  ["Cabillaud", "poisson", 0, ["g", "pièce"], ["Filet de cabillaud", "Dos de cabillaud"]],
  ["Calamar", "poisson", 0, ["g", "pièce"], ["Calamars"]],
  ["Colin", "poisson", 0, ["g", "pièce"], []],
  ["Crevette", "poisson", 0, ["g", "pièce"], ["Crevettes", "Grosses crevettes", "crevettes crues", "crevettes décortiquées crues en petits morceaux"]],
  ["Lieu noir", "poisson", 0, ["g", "pièce"], ["Filet de lieu noir"]],
  ["Maquereau", "poisson", 0, ["g", "pièce"], []],
  ["Merlu", "poisson", 0, ["g", "pièce"], ["Filet de merlu"]],
  ["Morue salée", "poisson", 0, ["g", "pièce"], []],
  ["Moule", "poisson", 0, ["g", "pièce"], ["Moules"]],
  ["Poisson blanc", "poisson", 0, ["g", "pièce"], ["Poissons en tranches (mérou, cabillaud...)"]],
  ["Saint-Jacques", "poisson", 0, ["g", "pièce"], ["noix de saint-jacques"]],
  ["Sardine", "poisson", 0, ["g", "pièce"], ["sardines"]],
  ["Saumon", "poisson", 0, ["g", "pièce"], ["Filet de saumon", "filet de saumon", "pavé de saumon"]],
  ["Saumon fumé", "poisson", 0, ["g", "pièce"], ["Miettes de saumon fumé à chaud"]],
  ["Surimi", "poisson", 0, ["g", "pièce"], []],
  ["Thon", "poisson", 0, ["g", "pièce"], ["thon frais"]],
  ["Truite", "poisson", 0, ["g", "pièce"], []],
  ["Falafel", "proteine_vege", 0, ["pièce"], ["Falafels"]],
  ["Seitan", "proteine_vege", 0, ["g", "pièce"], []],
  ["Steak végétarien", "proteine_vege", 0, ["g", "pièce"], ["Émincés de steak végétarien"]],
  ["Tempeh", "proteine_vege", 0, ["g", "pièce"], ["Dés de tempeh"]],
  ["Tofu", "proteine_vege", 0, ["g", "pièce"], ["tofu ferme"]],
  ["Cresson", "salade", 0, ["pièce", "g"], []],
  ["Little gem", "salade", 0, ["pièce", "g"], []],
  ["Mesclun", "salade", 0, ["pièce", "g"], []],
  ["Mâche", "salade", 0, ["pièce", "g"], []],
  ["Roquette", "salade", 0, ["pièce", "g"], []],
  ["Salade verte", "salade", 0, ["pièce", "g"], ["Batavia", "Feuilles de salade", "Laitue"]],
  ["Aïoli", "sauce", 0, ["cs", "cc"], []],
  ["Béchamel", "sauce", 0, ["cs", "cc"], []],
  ["Chutney d'oignon", "sauce", 0, ["cs", "cc"], []],
  ["Chutney de mangue", "sauce", 0, ["cs", "cc"], []],
  ["Crème balsamique", "sauce", 0, ["cs", "cc"], []],
  ["Harissa", "sauce", 0, ["cs", "cc"], ["Sauce rouge épicée (de type harissa)", "Sauce rouge épicée (harissa)", "Sauce rouge épicée (type harissa)", "Sauce rouge épicée de type harissa", "piment rouge en pâte ou harissa"]],
  ["Hello Umami", "sauce", 0, ["cs", "cc"], []],
  ["Houmous", "sauce", 0, ["cs", "cc"], ["hummus"]],
  ["Ketchup", "sauce", 0, ["cs", "cc"], ["Ketchup fumé"]],
  ["Ketjap", "sauce", 0, ["cs", "cc", "ml"], []],
  ["Mayonnaise", "sauce", 0, ["cs", "cc"], ["mayo"]],
  ["Miso", "sauce", 0, ["cs", "cc"], ["Miso blanc"]],
  ["Moutarde", "sauce", 0, ["cs", "cc"], []],
  ["Moutarde de Dijon", "sauce", 0, ["cs", "cc"], ["moutarde dijon"]],
  ["Nuoc-mâm", "sauce", 0, ["cs", "cc"], ["Sauce nuoc-mâm", "nuoc mâm", "nuoc-mâm", "nuoc-mâm (pour le plat)"]],
  ["Pesto", "sauce", 0, ["cs", "cc"], ["Crème de basilic", "Sauce pesto"]],
  ["Pâte de curry", "sauce", 0, ["cs", "cc"], ["pâte de curry rouge"]],
  ["Pâte de soja noir", "sauce", 0, ["cs", "cc"], []],
  ["Sambal", "sauce", 0, ["cs", "cc"], ["Pâte épicée indonésienne", "Sambal oelek"]],
  ["Sauce Worcestershire", "sauce", 0, ["cs", "cc"], ["worcestershire"]],
  ["Sauce asiatique", "sauce", 0, ["cs", "cc"], ["Sauce asiatique douce"]],
  ["Beurre blanc", "sauce", 0, ["cs", "cc"], ["Sauce au beurre blanc"]],
  ["Sauce au curry", "sauce", 0, ["cs", "cc"], []],
  ["Sauce au yaourt", "sauce", 0, ["cs", "cc"], []],
  ["Sauce barbecue", "sauce", 0, ["cs", "cc"], ["Sauce BBQ"]],
  ["Sauce bulgogi", "sauce", 0, ["cs", "cc"], []],
  ["Sauce chili", "sauce", 0, ["cs", "cc"], ["Sauce au chili sucrée et épicée"]],
  ["Sauce d'huître", "sauce", 0, ["cs", "cc"], []],
  ["Sauce de poisson", "sauce", 0, ["cs", "cc", "ml"], []],
  ["Sauce hoisin", "sauce", 0, ["cs", "cc", "g"], []],
  ["Sauce kimchi", "sauce", 0, ["cs", "cc"], []],
  ["Sauce soja", "sauce", 1, ["cs", "ml", "cc"], ["Sauce soja ou Tamari", "Sauce soja à faible teneur en sel", "sauce soja classique"]],
  ["Sauce teriyaki", "sauce", 0, ["cs", "cc"], []],
  ["Sauce tomate", "sauce", 0, ["cs", "cc"], []],
  ["Sauce vietnamienne", "sauce", 0, ["cs", "cc"], []],
  ["Sriracha", "sauce", 0, ["cs", "cc"], []],
  ["Tabasco", "sauce", 0, ["cs", "cc"], []],
  ["Tahini", "sauce", 0, ["cs", "cc"], []],
  ["Vinaigre", "sauce", 1, ["cs", "cc"], []],
  ["Vinaigre balsamique", "sauce", 1, ["cs", "cc"], ["Vinaigre balsamique noir"]],
  ["Vinaigre de cidre", "sauce", 0, ["cs", "cc"], []],
  ["Vinaigre de riz", "sauce", 0, ["cs", "cc"], ["Vinaigre japonais"]],
  ["Vinaigre de vin", "sauce", 1, ["cs", "cc"], ["Vinaigre de vin blanc"]],
  ["Zhoug", "sauce", 0, ["cs", "cc"], []],
  ["Cacao", "sucre", 0, ["g", "cs", "cc"], ["cacao en poudre"]],
  ["Chocolat noir", "sucre", 0, ["g", "cs", "cc"], ["chocolat", "chocolat pâtissier"]],
  ["Miel", "sucre", 1, ["cs", "cc"], []],
  ["Sirop d'érable", "sucre", 0, ["g", "cs", "cc"], ["sirop d erable"]],
  ["Sirop de Liège", "sucre", 0, ["cs", "g"], []],
  ["Sucre", "sucre", 1, ["g", "cs", "cc"], ["Sucre en poudre", "sucre (pour le plat)"]],
  ["Sucre vanillé", "sucre", 1, ["sachet"], []],
  ["Patate douce", "tubercule", 0, ["g", "pièce"], ["Patates douces"]],
  ["Pomme de terre", "tubercule", 0, ["g", "pièce"], ["Dés de pommes de terre", "Pommes de terre", "Pommes de terre (bintje)", "Quartiers de pommes de terre", "patate", "patates", "pdt"]],
  ["Topinambour", "tubercule", 0, ["g", "pièce"], []],
  ["Agneau", "viande", 0, ["g", "pièce"], []],
  ["Blanc de poulet", "viande", 0, ["g", "pièce"], ["Blancs de poulet", "Blancs de poulet découpés en lanières", "Blancs de poulet en morceaux", "Filet de poulet"]],
  ["Bœuf", "viande", 0, ["g"], ["Boeuf maigre à braiser", "Bœuf maigre", "Bœuf mijoté en sauce", "Bœuf pour bourguignon", "Bœuf très tendre", "boeuf", "boeuf à pot-au-feu"]],
  ["Bœuf haché", "viande", 0, ["g", "pièce"], ["Boulettes de bœuf haché assaisonnées aux épices kefta", "Bœuf haché assaisonné", "Bœuf haché aux épices orientales"]],
  ["Canard", "viande", 0, ["g", "pièce"], []],
  ["Cerf haché", "viande", 0, ["g", "pièce"], []],
  ["Cuisse de canard confite", "viande", 0, ["g", "pièce"], ["Cuisses de canard confites"]],
  ["Côte de porc", "viande", 0, ["g", "pièce"], ["côtes de porc"]],
  ["Dinde", "viande", 0, ["g", "pièce"], ["escalope de dinde"]],
  ["Escalope de veau", "viande", 0, ["g", "pièce"], []],
  ["Gigot d'agneau", "viande", 0, ["g", "pièce"], []],
  ["Magret de canard", "viande", 0, ["g", "pièce"], ["magret"]],
  ["Os à moelle", "viande", 0, ["g", "pièce"], ["os à moelle"]],
  ["Pilon de poulet", "viande", 0, ["g", "pièce"], ["Pilons de poulet"]],
  ["Porc", "viande", 0, ["g", "pièce"], ["pork"]],
  ["Porc haché", "viande", 0, ["g", "pièce"], ["Viande de porc fermier hachée", "Viande hachée de porc", "porc haché", "échine de porc hachée"]],
  ["Poulet", "viande", 0, ["g", "pièce"], ["poulet coupé en morceaux avec carcasses"]],
  ["Poulet haché", "viande", 0, ["g", "pièce"], ["Poulet haché épicé à l'orientale"]],
  ["Rôti de porc", "viande", 0, ["g", "pièce"], []],
  ["Sanglier", "viande", 0, ["g", "pièce"], []],
  ["Steak de bœuf", "viande", 0, ["g", "pièce"], ["steaks de bœuf", "Émincés de steak"]],
  ["Steak haché", "viande", 0, ["g", "pièce"], []],
  ["Veau", "viande", 0, ["g", "pièce"], ["Blanquette de veau"]],
  ["Viande hachée", "viande", 0, ["g", "pièce"], ["Viande hachée (ex: basse côte)", "Viande hachée 15% MG", "Viande hachée de bœuf, porc et veau assaisonnée"]],
  ["Penne", "cereale", 0, ["g"], []],
  ["Rigatoni", "cereale", 0, ["g"], []],
  ["Linguine", "cereale", 0, ["g"], []],
  ["Casarecce", "cereale", 0, ["g"], []],
  ["Conchiglie", "cereale", 0, ["g"], []],
  ["Pâtes de riz", "cereale", 0, ["g"], ["pâtes à la semoule de riz"]],
  ["Riz basmati", "cereale", 0, ["g"], []],
  ["Riz jasmin", "cereale", 0, ["g"], []],
  ["Riz long grain", "cereale", 0, ["g"], []],
  ["Riz à risotto", "cereale", 0, ["g"], ["Riz pour risotto", "riz risotto"]],
  ["Riz rond", "cereale", 0, ["g"], []],
  ["Couscous perlé", "cereale", 0, ["g"], []],
  ["Semoule complète", "cereale", 0, ["g"], []],
  ["Nouilles chinoises", "cereale", 0, ["g"], []],
  ["Nouilles complètes", "cereale", 0, ["g"], []],
  ["Vermicelles", "cereale", 0, ["g"], []],
  ["Vermicelles de riz", "cereale", 0, ["g"], []],
  ["Nouilles plates de riz", "cereale", 0, ["g"], []],
  ["Tomate cerise", "legume", 0, ["pièce", "g"], ["Tomates cerises rouges", "tomates cerises"]],
  ["Tomate roma", "legume", 0, ["pièce", "g"], ["Mini-tomates roma", "Tomate prune", "Tomates prunes"]],
  ["Tomates en cubes (conserve)", "conserve", 0, ["boîte", "g"], ["Cubes de tomates", "Cubes de tomate"]],
  ["Tomates concassées", "conserve", 0, ["boîte", "g", "ml"], ["Tomates concassées égouttées"]],
  ["Huile de sésame", "matiere_grasse", 1, ["cs", "ml"], []],
  ["Huile de tournesol", "matiere_grasse", 1, ["cs", "ml"], []],
  ["Huile d'arachide", "matiere_grasse", 1, ["cs", "ml"], []],
  ["Cassonade", "sucre", 0, ["g", "cs", "cc"], ["sucre roux"]],
  ["Sucre en morceaux", "sucre", 1, ["pièce", "g"], []],
  ["Farine de sarrasin", "epice", 1, ["g", "cs"], []],
  ["Maïzena", "epice", 1, ["cc", "cs", "pincée"], []],
  ["Fécule de pomme de terre", "epice", 1, ["cc", "cs", "pincée"], []],
  ["Panko", "epice", 0, ["cc", "cs", "pincée"], ["Chapelure panko"]],
  ["Poivre 4 épices", "epice", 1, ["pincée", "cc"], []],
  ["Gros sel", "epice", 1, ["pincée", "cc", "g"], []],
  ["Curry vert", "epice", 1, ["cc", "cs", "sachet"], ["Épices de curry vert"]],
  ["Curry jaune", "epice", 1, ["cc", "cs", "sachet"], ["Épices de curry jaune"]],
  ["Graines de coriandre", "epice", 1, ["cc", "cs", "pincée"], []],
  ["Matière grasse", "lait_creme", 1, ["g", "cs"], []],
  ["Beurre allégé", "lait_creme", 1, ["g", "cs"], []],
  ["Crème de coco", "conserve", 0, ["ml", "boîte"], []],
  ["Fromage à la grecque", "fromage", 0, ["g", "tranche"], []],
  ["Grana Padano", "fromage", 0, ["g", "tranche"], ["Copeaux de Grana Padano AOP"]],
  ["Chèvre frais", "fromage", 0, ["g", "tranche"], ["Fromage de chèvre frais"]],
  ["Bûche de chèvre", "fromage", 0, ["g", "tranche"], ["Fromage de chèvre en bûche"]],
  ["Bouchées de chèvre au miel", "fromage", 0, ["pièce", "g"], []],
  ["Jalapeño", "aromate", 0, ["pièce", "g"], []],
  ["Piment oiseau", "aromate", 0, ["pièce", "g"], []],
  ["Piment rouge", "aromate", 0, ["pièce", "g"], []],
  ["Piment vert", "aromate", 0, ["pièce", "g"], ["piments verts"]],
  ["Purée de piment", "sauce", 0, ["cc", "cs"], []],
  ["Purée de gingembre", "sauce", 0, ["cc", "cs"], []],
  ["Persil plat", "aromate", 0, ["bouquet", "g"], ["Persil plat frais"]],
  ["Persil frisé", "aromate", 0, ["bouquet", "g"], ["Persil frisé frais"]],
  ["Ciboulette chinoise", "aromate", 0, ["bouquet", "g"], []],
  ["Ciboulette thaï", "aromate", 0, ["bouquet", "g"], []],
  ["Champignon de Paris", "legume", 0, ["g", "boîte"], ["Champignons de Paris"]],
  ["Champignon parfumé", "legume", 0, ["g", "boîte"], ["champignons parfumés"]],
  ["Champignons en boîte", "conserve", 0, ["boîte", "g"], ["Champignons de Paris en boîte"]],
  ["Poivron rouge", "legume", 0, ["pièce", "g"], ["poivrons rouges"]],
  ["Poivron pointu", "legume", 0, ["pièce", "g"], ["Poivron rouge pointu", "Poivron vert pointu"]],
  ["Carotte jaune", "legume", 0, ["pièce", "g"], []],
  ["Brocoli bimi", "legume", 0, ["pièce", "g"], []],
  ["Céleri-branche", "legume", 0, ["branche", "pièce", "g"], []],
  ["Épinards surgelés", "legume", 0, ["g", "sachet"], []],
  ["Haricots plats", "legume", 0, ["pièce", "g"], ["Haricots plats coupés"]],
  ["Mandarine", "fruit", 0, ["pièce", "g"], []],
  ["Pommes de terre grenailles", "tubercule", 0, ["g", "pièce"], ["Grenailles"]],
  ["Amandes effilées", "fruit_coque", 0, ["g", "cs"], []],
  ["Selle d'agneau", "viande", 0, ["g", "pièce"], ["Selles d'agneau ou morceaux tendres désossés", "selles d'agneau"]],
  ["Aiguillettes de poulet", "viande", 0, ["g", "pièce"], []],
  ["Escalope de poulet", "viande", 0, ["g", "pièce"], ["Escalopes de poulet", "escalopes de poulet coupées en tranches fines"]],
  ["Gyros de poulet", "viande", 0, ["g", "pièce"], []],
  ["Poulet kebab", "viande", 0, ["g", "pièce"], ["Émincés de poulet aux épices kebab"]],
  ["Poitrine de porc", "viande", 0, ["g", "pièce"], ["Poitrine de porc laquée"]],
  ["Échine de porc", "viande", 0, ["g", "pièce"], []],
  ["Paleron", "viande", 0, ["g"], ["Paleron ou bourguignon de bœuf"]],
  ["Jambon fumé", "charcuterie", 0, ["tranche", "g", "pièce"], ["Tranches de jambon fumé"]],
  ["Chair à saucisse", "charcuterie", 0, ["g"], ["Chair à saucisse (optionnel)"]],
  ["Saucisse fumée", "charcuterie", 0, ["pièce"], ["Saucisses fumées"]],
  ["Burger de sanglier", "viande", 0, ["pièce", "g"], []],
  ["Boulettes de cerf", "viande", 0, ["pièce", "g"], ["Boulettes de cerf aux herbes de Provence"]],
  ["Mayonnaise végétale", "sauce", 0, ["cs", "cc"], []],
  ["Mayonnaise au citron et poivre noir", "sauce", 0, ["cs", "cc"], []],
  ["Moutarde à l'ancienne", "sauce", 0, ["cs", "cc"], []],
  ["Sauce soja sucrée", "sauce", 0, ["cs", "ml", "cc"], []],
  ["Sauce yakitori", "sauce", 0, ["cs", "cc"], []],
  ["Sauce de poisson vegan", "sauce", 0, ["cs", "cc", "ml"], []],
  ["Coulis de tomate", "sauce", 0, ["ml", "cs"], ["coulis"]],
  ["Vinaigre blanc", "sauce", 1, ["cs", "cc"], []],
  ["Vinaigre balsamique blanc", "sauce", 1, ["cs", "cc"], []],
  // Lot A8 (26/12/2026) : légumes oubliés, fruits et plantes, jusque-là ajoutés au foyer en base.
  ["Radis noir", "legume", 0, ["pièce", "g"], ["radis noirs"]],
  ["Chou-rave", "legume", 0, ["pièce", "g"], ["choux-raves"]],
  ["Chou de Milan", "legume", 0, ["pièce", "g"], ["chou de Savoie"]],
  ["Pâtisson", "legume", 0, ["pièce", "g"], ["pâtissons"]],
  ["Persil tubéreux", "legume", 0, ["g", "pièce"], ["persil racine"]],
  ["Cerfeuil tubéreux", "legume", 0, ["g"], []],
  ["Crosne", "legume", 0, ["g"], ["crosnes", "crosnes du Japon"]],
  ["Ortie", "legume", 0, ["g"], ["orties", "jeunes orties"]],
  ["Oseille", "aromate", 0, ["g", "bouquet"], []],
  ["Pourpier", "salade", 0, ["g"], []],
  ["Pissenlit", "salade", 0, ["g"], ["feuilles de pissenlit"]],
  ["Claytone", "salade", 0, ["g"], ["claytone de Cuba", "pourpier d'hiver"]],
  ["Rhubarbe", "fruit", 0, ["g", "pièce"], []],
  ["Cassis", "fruit", 0, ["g"], []],
  ["Groseille", "fruit", 0, ["g"], ["groseilles"]],
  ["Mûre", "fruit", 0, ["g"], ["mûres"]],
  ["Coing", "fruit", 0, ["pièce", "g"], ["coings"]],
  ["Châtaigne", "fruit", 0, ["g"], ["châtaignes", "marrons"]],
  ["Carvi", "epice", 0, ["cc", "g"], []],
  ["Sarriette", "aromate", 0, ["bouquet", "g"], []],
  ["Livèche", "aromate", 0, ["bouquet", "g"], []],
  ["Menthe poivrée", "aromate", 0, ["bouquet", "g"], []],
  ["Mélisse séchée", "epice", 0, ["g"], ["mélisse"]],
  ["Tilleul séché", "epice", 0, ["g"], ["tilleul"]],
  ["Camomille séchée", "epice", 0, ["g"], ["camomille"]],
  ["Feuilles d'ortie séchées", "epice", 0, ["g"], ["ortie séchée"]],
  ["Racine de pissenlit séchée", "epice", 0, ["g"], ["racine de pissenlit"]]
];

/** Types acceptés par gabarit du vide-frigo (étape 3). Absents = basiques, jamais proposés. */
export const TEMPLATE_TYPES = {
  "tpl-soupe": [
    "legume",
    "aromate",
    "tubercule",
    "cereale",
    "legumineuse",
    "viande",
    "charcuterie",
    "fromage",
    "lait_creme",
    "proteine_vege",
    "fruit_coque",
    "conserve"
  ],
  "tpl-poelee": [
    "legume",
    "aromate",
    "tubercule",
    "legumineuse",
    "viande",
    "charcuterie",
    "poisson",
    "fromage",
    "proteine_vege",
    "fruit_coque",
    "conserve"
  ],
  "tpl-salade": [
    "legume",
    "salade",
    "fruit",
    "aromate",
    "legumineuse",
    "charcuterie",
    "poisson",
    "oeuf",
    "fromage",
    "proteine_vege",
    "fruit_coque",
    "conserve",
    "sauce"
  ],
  "tpl-omelette": [
    "legume",
    "aromate",
    "tubercule",
    "viande",
    "charcuterie",
    "poisson",
    "oeuf",
    "fromage",
    "lait_creme",
    "proteine_vege"
  ],
  "tpl-wok": [
    "legume",
    "aromate",
    "cereale",
    "viande",
    "poisson",
    "proteine_vege",
    "conserve",
    "sauce"
  ],
  "tpl-gratin": [
    "legume",
    "aromate",
    "tubercule",
    "viande",
    "charcuterie",
    "poisson",
    "fromage",
    "lait_creme",
    "proteine_vege",
    "fruit_coque",
    "conserve"
  ],
  "tpl-bouillon": [
    "legume",
    "aromate",
    "tubercule",
    "cereale",
    "legumineuse",
    "viande",
    "poisson",
    "proteine_vege",
    "conserve"
  ],
  "tpl-julienne": [
    "legume",
    "salade",
    "aromate",
    "viande",
    "charcuterie",
    "poisson",
    "oeuf",
    "fromage",
    "proteine_vege"
  ],
  "tpl-wrap": [
    "legume",
    "salade",
    "aromate",
    "pain",
    "legumineuse",
    "viande",
    "charcuterie",
    "poisson",
    "oeuf",
    "fromage",
    "proteine_vege",
    "conserve",
    "sauce"
  ],
  "tpl-riz": [
    "legume",
    "aromate",
    "cereale",
    "legumineuse",
    "viande",
    "charcuterie",
    "poisson",
    "oeuf",
    "fromage",
    "proteine_vege",
    "conserve",
    "sauce"
  ],
  "tpl-tartine": [
    "legume",
    "salade",
    "aromate",
    "pain",
    "charcuterie",
    "poisson",
    "oeuf",
    "fromage",
    "proteine_vege",
    "conserve",
    "sauce"
  ]
};

/** Nom brut d'une recette (js/recipes-data.js, gelé) -> ingrédient(s) canonique(s). */
export const RECIPE_NAME_MAP = {
 "Pilons de poulet": [
  "Pilon de poulet"
 ],
 "Cubes de bouillon de bœuf": [
  "Bouillon de bœuf"
 ],
 "Tomates": [
  "Tomate"
 ],
 "Navets": [
  "Navet"
 ],
 "Carottes": [
  "Carotte"
 ],
 "Courgettes": [
  "Courgette"
 ],
 "Filet de poulet": [
  "Blanc de poulet"
 ],
 "Bœuf pour bourguignon": [
  "Bœuf"
 ],
 "Oignons": [
  "Oignon"
 ],
 "Champignons de Paris en boîte": [
  "Champignons en boîte"
 ],
 "Paleron ou bourguignon de bœuf": [
  "Paleron"
 ],
 "Tranche de lard": [
  "Lard fumé"
 ],
 "Gousses d'ail": [
  "Ail"
 ],
 "Concentré de tomates": [
  "Concentré de tomate"
 ],
 "Matière grasse": [
  "Matière grasse"
 ],
 "Feuille de laurier": [
  "Laurier"
 ],
 "Gruyère râpé": [
  "Gruyère"
 ],
 "Œufs": [
  "Œuf"
 ],
 "Crème fraîche épaisse": [
  "Crème fraîche"
 ],
 "Dés de jambon": [
  "Jambon"
 ],
 "Sucre en poudre": [
  "Sucre"
 ],
 "Beurre fondu": [
  "Beurre"
 ],
 "Rhum ou Grand Marnier": [
  "Rhum"
 ],
 "Filet de saumon": [
  "Saumon"
 ],
 "Semoule complète": [
  "Semoule complète"
 ],
 "Mélange d'épices africaines": [
  "Épices africaines"
 ],
 "Aneth, menthe et persil plat frais": [
  "Aneth",
  "Menthe",
  "Persil"
 ],
 "Vinaigre de vin blanc": [
  "Vinaigre de vin"
 ],
 "Huile d'olive extra-vierge": [
  "Huile d'olive"
 ],
 "Sel et poivre": [
  "Sel",
  "Poivre"
 ],
 "Boulettes de cerf aux herbes de Provence": [
  "Boulettes de cerf"
 ],
 "Purée de gingembre": [
  "Purée de gingembre"
 ],
 "Légumes à la provençale avec brocoli": [
  "Brocoli",
  "Courgette",
  "Aubergine",
  "Poivron"
 ],
 "Mélange d’épices africaines": [
  "Épices africaines"
 ],
 "Persil plat frais": [
  "Persil plat"
 ],
 "Fromage à la grecque": [
  "Fromage à la grecque"
 ],
 "Bouillon de légumes à faible teneur en sel": [
  "Bouillon de légumes"
 ],
 "Huile de tournesol": [
  "Huile de tournesol"
 ],
 "Cube de bouillon de bœuf": [
  "Bouillon de bœuf"
 ],
 "Huile d'olive extra vierge": [
  "Huile d'olive"
 ],
 "Gousse d'ail": [
  "Ail"
 ],
 "Menthe fraîche": [
  "Menthe"
 ],
 "Mini-pains pita": [
  "Pain pita"
 ],
 "Gyros de poulet": [
  "Gyros de poulet"
 ],
 "Lebné": [
  "Labné"
 ],
 "Céleri-branche": [
  "Céleri-branche"
 ],
 "Couscous perlé": [
  "Couscous perlé"
 ],
 "Cubes de tomates": [
  "Tomates en cubes (conserve)"
 ],
 "Saucisse de porc aux épices": [
  "Saucisse de porc"
 ],
 "Nouilles udon fraîches": [
  "Nouilles udon"
 ],
 "Tranches de jambon fumé": [
  "Jambon fumé"
 ],
 "Huile de sésame": [
  "Huile de sésame"
 ],
 "Persil plat et menthe frais": [
  "Persil",
  "Menthe"
 ],
 "Mélange d'épices du Moyen-Orient": [
  "Épices du Moyen-Orient"
 ],
 "Laitue": [
  "Salade verte"
 ],
 "Thym séché": [
  "Thym"
 ],
 "Cubes de tomate": [
  "Tomates en cubes (conserve)"
 ],
 "Cube de bouillon de légumes": [
  "Bouillon de légumes"
 ],
 "Mélange d'épices péruviennes": [
  "Épices péruviennes"
 ],
 "Poivron rouge pointu": [
  "Poivron pointu"
 ],
 "Émincés de steak végétarien": [
  "Steak végétarien"
 ],
 "Passata de tomate": [
  "Passata"
 ],
 "Cheddar râpé": [
  "Cheddar"
 ],
 "Boulettes porc et bœuf aux épices thaï": [
  "Porc haché",
  "Bœuf haché"
 ],
 "Dés de potimarron": [
  "Potimarron"
 ],
 "Épices de curry jaune": [
  "Curry jaune"
 ],
 "Riz long grain": [
  "Riz long grain"
 ],
 "Viande de porc fermier hachée": [
  "Porc haché"
 ],
 "Mélange d'herbes (menthe, coriandre, basilic thaï)": [
  "Menthe",
  "Coriandre",
  "Basilic thaï"
 ],
 "Piment rouge": [
  "Piment rouge"
 ],
 "Sauce de poisson vegan": [
  "Sauce de poisson vegan"
 ],
 "Eau bouillante": [
  "Eau"
 ],
 "Eau pour la sauce": [
  "Eau"
 ],
 "Bœuf mijoté en sauce": [
  "Bœuf"
 ],
 "Citronnelle fraîche": [
  "Citronnelle"
 ],
 "Pâte épicée indonésienne": [
  "Sambal"
 ],
 "Coriandre fraîche": [
  "Coriandre"
 ],
 "Curcuma en poudre": [
  "Curcuma"
 ],
 "Cube de bouillon de bœuf à faible teneur en sel": [
  "Bouillon de bœuf"
 ],
 "Sauce rouge épicée (de type harissa)": [
  "Harissa"
 ],
 "Poivre et sel": [
  "Sel",
  "Poivre"
 ],
 "Mini-concombre": [
  "Concombre"
 ],
 "Coriandre et menthe fraîches": [
  "Coriandre",
  "Menthe"
 ],
 "Jalapeño": [
  "Jalapeño"
 ],
 "Paprika fumé en poudre": [
  "Paprika fumé"
 ],
 "Huile d'olive vierge extra": [
  "Huile d'olive"
 ],
 "Bouchées de chèvre au miel": [
  "Bouchées de chèvre au miel"
 ],
 "Aneth et ciboulette frais": [
  "Aneth",
  "Ciboulette"
 ],
 "Beurre végétal": [
  "Margarine"
 ],
 "Roquette et mâche": [
  "Roquette",
  "Mâche"
 ],
 "Dés de pommes de terre": [
  "Pomme de terre"
 ],
 "Noix de pécan concassées": [
  "Noix de pécan"
 ],
 "Saucisses de porc à la tomate et au romarin": [
  "Saucisse de porc"
 ],
 "Rondelles de carotte": [
  "Carotte"
 ],
 "Amandes grillées et salées": [
  "Amande"
 ],
 "Raisins secs": [
  "Raisin sec"
 ],
 "Bouillon de bœuf à faible teneur en sel": [
  "Bouillon de bœuf"
 ],
 "Lentilles rouges fendues": [
  "Lentilles corail"
 ],
 "Noix de cajou concassées": [
  "Noix de cajou"
 ],
 "Yaourt entier bio": [
  "Yaourt"
 ],
 "Cube de bouillon de légumes à faible teneur en sel": [
  "Bouillon de légumes"
 ],
 "Filet de cabillaud": [
  "Cabillaud"
 ],
 "Bouillon de poisson ou de légumes": [
  "Bouillon de légumes"
 ],
 "Cacahuètes non salées": [
  "Cacahuète"
 ],
 "Bouillon de champignons ou de légumes": [
  "Bouillon de légumes"
 ],
 "Sauce rouge épicée (type harissa)": [
  "Harissa"
 ],
 "Crevettes": [
  "Crevette"
 ],
 "Mélange de gingembre, d'ail et de piment rouge": [
  "Gingembre",
  "Ail",
  "Piment"
 ],
 "Basilic thaï frais": [
  "Basilic thaï"
 ],
 "Épices de curry vert": [
  "Curry vert"
 ],
 "Dés de tempeh": [
  "Tempeh"
 ],
 "Mayonnaise au citron et poivre noir": [
  "Mayonnaise au citron et poivre noir"
 ],
 "Gomasio aux fines herbes": [
  "Gomasio"
 ],
 "Zaatar": [
  "Za'atar"
 ],
 "Filet de lieu noir": [
  "Lieu noir"
 ],
 "Riz jasmin": [
  "Riz jasmin"
 ],
 "Oignon émincé": [
  "Oignon"
 ],
 "Haricots verts coupés": [
  "Haricots verts"
 ],
 "Curry en poudre": [
  "Curry"
 ],
 "Sauce asiatique douce": [
  "Sauce asiatique"
 ],
 "Mayonnaise végétale": [
  "Mayonnaise végétale"
 ],
 "Nouilles plates de riz": [
  "Nouilles plates de riz"
 ],
 "Menthe, coriandre et basilic thaï": [
  "Menthe",
  "Coriandre",
  "Basilic thaï"
 ],
 "Bouillon de poulet à faible teneur en sel": [
  "Bouillon de volaille"
 ],
 "Sauce soja à faible teneur en sel": [
  "Sauce soja"
 ],
 "Sauce rouge épicée de type harissa": [
  "Harissa"
 ],
 "Poitrine de porc laquée": [
  "Poitrine de porc"
 ],
 "Demi-baguette": [
  "Baguette"
 ],
 "Mélange d’épices coréennes": [
  "Épices coréennes"
 ],
 "Chou rouge, blanc et carotte": [
  "Chou rouge",
  "Chou blanc",
  "Carotte"
 ],
 "Champignons": [
  "Champignon"
 ],
 "Émincés de steak": [
  "Steak de bœuf"
 ],
 "Mélange d'épices coréennes": [
  "Épices coréennes"
 ],
 "Cacahuètes salées": [
  "Cacahuète"
 ],
 "Sauce soja sucrée": [
  "Sauce soja sucrée"
 ],
 "Filet de merlu": [
  "Merlu"
 ],
 "Mélange à sauter avec champignons": [
  "Champignon",
  "Poivron",
  "Oignon"
 ],
 "Grosses crevettes": [
  "Crevette"
 ],
 "Brocoli Bimi": [
  "Brocoli bimi"
 ],
 "Noix de coco râpée": [
  "Noix de coco"
 ],
 "Haricots plats coupés": [
  "Haricots plats"
 ],
 "Riz basmati": [
  "Riz basmati"
 ],
 "Carotte jaune": [
  "Carotte jaune"
 ],
 "Sauce rouge épicée (harissa)": [
  "Harissa"
 ],
 "Miettes de saumon fumé à chaud": [
  "Saumon fumé"
 ],
 "Maïs en conserve": [
  "Maïs"
 ],
 "Sauce au chili sucrée et épicée": [
  "Sauce chili"
 ],
 "Paprika en poudre": [
  "Paprika"
 ],
 "Persil plat et basilic frais": [
  "Persil",
  "Basilic"
 ],
 "Petit pain aux graines de pavot": [
  "Pain à burger"
 ],
 "Fromage italien râpé": [
  "Fromage râpé"
 ],
 "Beurre [végétal]": [
  "Beurre"
 ],
 "Vinaigre balsamique blanc": [
  "Vinaigre balsamique blanc"
 ],
 "Cubes de tomate à l'ail et oignon": [
  "Tomate",
  "Ail",
  "Oignon"
 ],
 "Mélange d’épices siciliennes": [
  "Épices siciliennes"
 ],
 "Crème de basilic": [
  "Pesto"
 ],
 "Vinaigre balsamique noir": [
  "Vinaigre balsamique"
 ],
 "Poivre noir": [
  "Poivre"
 ],
 "Rigatoni": [
  "Rigatoni"
 ],
 "Basilic frais": [
  "Basilic"
 ],
 "Parmigiano Reggiano AOP": [
  "Parmesan"
 ],
 "Pistaches": [
  "Pistache"
 ],
 "Penne": [
  "Penne"
 ],
 "Bœuf haché aux épices orientales": [
  "Bœuf haché"
 ],
 "Mélange d’épices péruviennes": [
  "Épices péruviennes"
 ],
 "Boulettes de bœuf haché assaisonnées aux épices kefta": [
  "Bœuf haché"
 ],
 "Gingembre frais": [
  "Gingembre"
 ],
 "Miso blanc": [
  "Miso"
 ],
 "Betteraves rouges cuites": [
  "Betterave"
 ],
 "Morceaux de dattes séchées": [
  "Datte"
 ],
 "Saucisse de porc, marjolaine et ail": [
  "Saucisse de porc"
 ],
 "Riz pour risotto": [
  "Riz à risotto"
 ],
 "Gouda râpé": [
  "Gouda"
 ],
 "Émincés de poulet aux épices kebab": [
  "Poulet kebab"
 ],
 "Linguine": [
  "Linguine"
 ],
 "Tomates prunes": [
  "Tomate roma"
 ],
 "Falafels": [
  "Falafel"
 ],
 "Grenailles": [
  "Pommes de terre grenailles"
 ],
 "Casarecce": [
  "Casarecce"
 ],
 "Persil plat et ciboulette frais": [
  "Persil",
  "Ciboulette"
 ],
 "Mélange belge d'épices pour viande hachée": [
  "Épices pour viande hachée"
 ],
 "Ciboulette fraîche": [
  "Ciboulette"
 ],
 "Mini-tomates roma": [
  "Tomate roma"
 ],
 "Fromage de chèvre frais": [
  "Chèvre frais"
 ],
 "Conchiglie": [
  "Conchiglie"
 ],
 "Saucisses de poulet assaisonnées": [
  "Saucisse de poulet"
 ],
 "Aneth frais": [
  "Aneth"
 ],
 "Pita": [
  "Pain pita"
 ],
 "Poivron vert pointu": [
  "Poivron pointu"
 ],
 "Portobello": [
  "Champignon portobello"
 ],
 "Sauce BBQ": [
  "Sauce barbecue"
 ],
 "Persil frisé frais": [
  "Persil frisé"
 ],
 "Ciabatta complète": [
  "Ciabatta"
 ],
 "Tortillas": [
  "Tortilla"
 ],
 "Viande hachée de bœuf, porc et veau assaisonnée": [
  "Viande hachée"
 ],
 "Mélange de légumes italiens avec des champignons": [
  "Courgette",
  "Aubergine",
  "Poivron",
  "Champignon"
 ],
 "Crème aigre bio": [
  "Crème aigre"
 ],
 "Aiguillettes de poulet": [
  "Aiguillettes de poulet"
 ],
 "Chapelure panko": [
  "Panko"
 ],
 "Ketchup fumé": [
  "Ketchup"
 ],
 "Quartiers de pommes de terre": [
  "Pomme de terre"
 ],
 "Poulet haché épicé à l'orientale": [
  "Poulet haché"
 ],
 "Nouilles complètes": [
  "Nouilles complètes"
 ],
 "Burger de sanglier": [
  "Burger de sanglier"
 ],
 "Pain à burger aux graines de sésame": [
  "Pain à burger"
 ],
 "Mini-tortilla au blé complet": [
  "Tortilla"
 ],
 "Tomate prune": [
  "Tomate roma"
 ],
 "Mozzarella râpée": [
  "Mozzarella"
 ],
 "Bœuf haché assaisonné": [
  "Bœuf haché"
 ],
 "Tomates cerises rouges": [
  "Tomate cerise"
 ],
 "Copeaux de Grana Padano AOP": [
  "Grana Padano"
 ],
 "Noix concassées": [
  "Noix"
 ],
 "Dés de fromage bleu": [
  "Fromage bleu"
 ],
 "Patates douces": [
  "Patate douce"
 ],
 "Coriandre en poudre, piment doux en poudre, sel et poivre": [
  "Sel",
  "Poivre"
 ],
 "Brie de Meaux": [
  "Brie"
 ],
 "semoule de couscous grain moyen": [
  "Couscous"
 ],
 "margarine végétale ou beurre": [
  "Beurre"
 ],
 "curcuma": [
  "Curcuma"
 ],
 "graines de coriandre": [
  "Graines de coriandre"
 ],
 "échalotes": [
  "Échalote"
 ],
 "crème de coco": [
  "Crème de coco"
 ],
 "pâte de curry rouge": [
  "Pâte de curry"
 ],
 "cumin": [
  "Cumin"
 ],
 "petit piment": [
  "Piment"
 ],
 "basilic": [
  "Basilic"
 ],
 "Épinards surgelés": [
  "Épinards surgelés"
 ],
 "Fromage de chèvre en bûche": [
  "Bûche de chèvre"
 ],
 "Champignons de Paris": [
  "Champignon de Paris"
 ],
 "Poivron rouge": [
  "Poivron rouge"
 ],
 "Nouilles chinoises": [
  "Nouilles chinoises"
 ],
 "Pain libanais complet": [
  "Pain pita"
 ],
 "Chou pointu émincé": [
  "Chou pointu"
 ],
 "Pains pour hamburger": [
  "Pain à burger"
 ],
 "Cumin en poudre": [
  "Cumin"
 ],
 "Coriandre et gingembre en poudre": [
  "Coriandre",
  "Gingembre moulu"
 ],
 "Œuf (facultatif)": [
  "Œuf"
 ],
 "Cornichons": [
  "Cornichon"
 ],
 "Feuilles de salade": [
  "Salade verte"
 ],
 "Tranches de toastinettes": [
  "Toastinette"
 ],
 "Champignons grillés (ou autres légumes)": [
  "Champignon"
 ],
 "Crème": [
  "Crème liquide"
 ],
 "Escalopes de poulet": [
  "Escalope de poulet"
 ],
 "Parmesan en copeaux": [
  "Parmesan"
 ],
 "Biscottes": [
  "Biscotte"
 ],
 "Œufs durs": [
  "Œuf"
 ],
 "Piment d'Espelette, paprika ou cumin": [
  "Piment d'Espelette"
 ],
 "Beurre allégé": [
  "Beurre allégé"
 ],
 "Crème fraîche légère": [
  "Crème fraîche"
 ],
 "Parmesan râpé": [
  "Parmesan"
 ],
 "Riz rond": [
  "Riz rond"
 ],
 "Farine type 55": [
  "Farine"
 ],
 "Levure de boulanger (en cube)": [
  "Levure"
 ],
 "Viande hachée (ex: basse côte)": [
  "Viande hachée"
 ],
 "Ail réduit en purée": [
  "Ail"
 ],
 "Tomates concassées égouttées": [
  "Tomates concassées"
 ],
 "Persil haché à la main": [
  "Persil"
 ],
 "Purée de piment": [
  "Purée de piment"
 ],
 "Blancs de poulet en morceaux": [
  "Blanc de poulet"
 ],
 "Ail haché": [
  "Ail"
 ],
 "Citrons": [
  "Citron"
 ],
 "Poissons en tranches (mérou, cabillaud...)": [
  "Poisson blanc"
 ],
 "Oignons hachés": [
  "Oignon"
 ],
 "Gousses d'ail écrasées": [
  "Ail"
 ],
 "Gingembre frais haché": [
  "Gingembre"
 ],
 "Piment vert": [
  "Piment vert"
 ],
 "Aubergines": [
  "Aubergine"
 ],
 "Oignon coupé en tranches fines": [
  "Oignon"
 ],
 "Tomates coupées en morceaux": [
  "Tomate"
 ],
 "Graines de fenouil moulues": [
  "Graines de fenouil"
 ],
 "poulet coupé en morceaux avec carcasses": [
  "Poulet"
 ],
 "tandoori masala": [
  "Tandoori masala"
 ],
 "piment en poudre": [
  "Piment en poudre"
 ],
 "cannelle en poudre": [
  "Cannelle"
 ],
 "clous de girofle écrasés": [
  "Clou de girofle"
 ],
 "pots de yaourt type bulgare": [
  "Yaourt"
 ],
 "tomates moyennes mixées": [
  "Tomate"
 ],
 "oignons moyens hachés": [
  "Oignon"
 ],
 "gousses d'ail et 3 cm de gingembre mixés": [
  "Ail",
  "Gingembre"
 ],
 "noix de cajou mixées finement": [
  "Noix de cajou"
 ],
 "crème fraîche fouettée": [
  "Crème fraîche"
 ],
 "feuilles de coriandre hachées": [
  "Coriandre"
 ],
 "beurre clarifié (ghee)": [
  "Ghee"
 ],
 "Blancs de poulet découpés en lanières": [
  "Blanc de poulet"
 ],
 "Huile pour graisser": [
  "Huile"
 ],
 "Gousse d'ail pilée": [
  "Ail"
 ],
 "Sauce soja ou Tamari": [
  "Sauce soja"
 ],
 "Vinaigre japonais": [
  "Vinaigre de riz"
 ],
 "Blanquette de veau": [
  "Veau"
 ],
 "Bouillon de poule": [
  "Bouillon de volaille"
 ],
 "Oignon jaune": [
  "Oignon"
 ],
 "Champignons coupés": [
  "Champignon"
 ],
 "Jaune d'œuf": [
  "Œuf"
 ],
 "Chair à saucisse (optionnel)": [
  "Chair à saucisse"
 ],
 "Persil et basilic": [
  "Persil",
  "Basilic"
 ],
 "citronnelle": [
  "Citronnelle"
 ],
 "échalotes (thaï si possible)": [
  "Échalote"
 ],
 "piments verts": [
  "Piment vert"
 ],
 "gingembre ou galanga": [
  "Gingembre"
 ],
 "nuoc-mâm": [
  "Nuoc-mâm"
 ],
 "coriandre fraîche avec tiges et racines": [
  "Coriandre"
 ],
 "coriandre en poudre": [
  "Coriandre"
 ],
 "lait de coco (pour la pâte)": [
  "Lait de coco"
 ],
 "crevettes crues": [
  "Crevette"
 ],
 "aubergines moyennes": [
  "Aubergine"
 ],
 "poivrons rouges": [
  "Poivron rouge"
 ],
 "nuoc-mâm (pour le plat)": [
  "Nuoc-mâm"
 ],
 "sucre (pour le plat)": [
  "Sucre"
 ],
 "coriandre fraîche (feuilles)": [
  "Coriandre"
 ],
 "basilic (thaï si possible)": [
  "Basilic"
 ],
 "Bœuf maigre": [
  "Bœuf"
 ],
 "Ciboulette thaï": [
  "Ciboulette thaï"
 ],
 "Nouilles de riz fraîches": [
  "Nouilles de riz"
 ],
 "Étoile de badiane": [
  "Badiane"
 ],
 "Sauce nuoc-mâm": [
  "Nuoc-mâm"
 ],
 "farine tamisée": [
  "Farine"
 ],
 "levure": [
  "Levure"
 ],
 "échine de porc hachée": [
  "Porc haché"
 ],
 "oignons moyens émincés": [
  "Oignon"
 ],
 "champignons parfumés": [
  "Champignon parfumé"
 ],
 "saucisse chinoise coupée en rondelles": [
  "Saucisse chinoise"
 ],
 "œufs durs coupés en dés": [
  "Œuf"
 ],
 "pavé de saumon": [
  "Saumon"
 ],
 "Viande hachée 15% MG": [
  "Viande hachée"
 ],
 "Boulgour haché fin": [
  "Boulgour"
 ],
 "Poivre 4 épices": [
  "Poivre 4 épices"
 ],
 "Bâtons de cannelle": [
  "Cannelle"
 ],
 "Pignons de pin": [
  "Pignon de pin"
 ],
 "Amandes effilées": [
  "Amandes effilées"
 ],
 "Pommes de terre": [
  "Pomme de terre"
 ],
 "Noix de muscade": [
  "Muscade"
 ],
 "Beurre (pour la béchamel)": [
  "Beurre"
 ],
 "ramen (ou nouilles de blé chinoises)": [
  "Nouilles de blé"
 ],
 "steaks de bœuf": [
  "Steak de bœuf"
 ],
 "chou chinois": [
  "Chou chinois"
 ],
 "oignons nouveaux": [
  "Oignon nouveau"
 ],
 "sauce Yakitori": [
  "Sauce yakitori"
 ],
 "cubes de bouillon de poule": [
  "Bouillon de volaille"
 ],
 "fécule de pomme de terre": [
  "Fécule de pomme de terre"
 ],
 "porc haché": [
  "Porc haché"
 ],
 "crevettes décortiquées crues en petits morceaux": [
  "Crevette"
 ],
 "ciboule hachée finement": [
  "Ciboule"
 ],
 "huile végétale de colza": [
  "Huile de colza"
 ],
 "sauce soja classique": [
  "Sauce soja"
 ],
 "bouillon de poule en poudre": [
  "Bouillon de volaille"
 ],
 "gingembre frais râpé ou jus de gingembre": [
  "Gingembre"
 ],
 "Blancs de poulet": [
  "Blanc de poulet"
 ],
 "Tranches de bacon": [
  "Bacon"
 ],
 "Toastinettes": [
  "Toastinette"
 ],
 "Bière brune": [
  "Bière"
 ],
 "Pain de campagne non tranché": [
  "Pain de campagne"
 ],
 "Tranches de jambon blanc": [
  "Jambon"
 ],
 "Moutarde à l'ancienne": [
  "Moutarde à l'ancienne"
 ],
 "Nems": [
  "Nem"
 ],
 "Bœuf très tendre": [
  "Bœuf"
 ],
 "Curry doux en poudre": [
  "Curry"
 ],
 "Ail émincé": [
  "Ail"
 ],
 "Vermicelles de riz": [
  "Vermicelles de riz"
 ],
 "Batavia": [
  "Salade verte"
 ],
 "Soja frais": [
  "Fèves de soja"
 ],
 "Arachides": [
  "Cacahuète"
 ],
 "Cuisses de canard confites": [
  "Cuisse de canard confite"
 ],
 "Pommes de terre (bintje)": [
  "Pomme de terre"
 ],
 "pâtes à la semoule de riz": [
  "Pâtes de riz"
 ],
 "escalopes de poulet coupées en tranches fines": [
  "Escalope de poulet"
 ],
 "œufs battus": [
  "Œuf"
 ],
 "gousses d'ail hachées": [
  "Ail"
 ],
 "vinaigre blanc": [
  "Vinaigre blanc"
 ],
 "nuoc mâm": [
  "Nuoc-mâm"
 ],
 "sucre roux": [
  "Cassonade"
 ],
 "piment rouge en pâte ou harissa": [
  "Harissa"
 ],
 "arachides émincées": [
  "Cacahuète"
 ],
 "oignons verts tendres coupés très finement": [
  "Oignon nouveau"
 ],
 "Calamars": [
  "Calamar"
 ],
 "Moules": [
  "Moule"
 ],
 "Poivrons": [
  "Poivron"
 ],
 "Selles d'agneau ou morceaux tendres désossés": [
  "Selle d'agneau"
 ],
 "Olives vertes": [
  "Olive"
 ],
 "Huile d'olive vierge": [
  "Huile d'olive"
 ],
 "Épices (muscade, gingembre, coriandre, cannelle...)": [
  "Muscade",
  "Gingembre moulu",
  "Coriandre",
  "Cannelle"
 ],
 "Safran jaune": [
  "Safran"
 ],
 "choucroute": [
  "Choucroute"
 ],
 "lard fumé": [
  "Lard fumé"
 ],
 "palette": [
  "Palette"
 ],
 "saindoux": [
  "Saindoux"
 ],
 "grains de genièvre": [
  "Genièvre"
 ],
 "oignon piqué de clous de girofle": [
  "Oignon",
  "Clou de girofle"
 ],
 "riesling": [
  "Vin blanc"
 ],
 "saucisses de Strasbourg": [
  "Saucisse de Strasbourg"
 ],
 "Boeuf maigre à braiser": [
  "Bœuf"
 ],
 "Cassonade": [
  "Cassonade"
 ],
 "Lard fumé entier": [
  "Lard fumé"
 ],
 "Tranches de pain d'épices": [
  "Pain d'épices"
 ],
 "Sel de Guérande": [
  "Sel"
 ],
 "endives": [
  "Endive"
 ],
 "jambon": [
  "Jambon"
 ],
 "Tomates fraîches ou pelées": [
  "Tomate"
 ],
 "ail écrasé": [
  "Ail"
 ],
 "chili en poudre": [
  "Piment en poudre"
 ],
 "haricots rouges égouttés": [
  "Haricots rouges"
 ],
 "persil pour décorer": [
  "Persil"
 ],
 "chou blanc": [
  "Chou blanc"
 ],
 "vermicelles": [
  "Vermicelles"
 ],
 "courge spaghetti": [
  "Courge spaghetti"
 ],
 "boeuf à pot-au-feu": [
  "Bœuf"
 ],
 "os à moelle": [
  "Os à moelle"
 ],
 "poireaux": [
  "Poireau"
 ],
 "raves ou navets": [
  "Navet"
 ],
 "céleri": [
  "Céleri"
 ],
 "clous de girofle": [
  "Clou de girofle"
 ],
 "bouquet garni (thym, laurier, persil)": [
  "Bouquet garni"
 ],
 "Saucisses": [
  "Saucisse"
 ],
 "Lardons fumés": [
  "Lardons"
 ],
 "Farine de sarrasin": [
  "Farine de sarrasin"
 ],
 "Gros sel": [
  "Gros sel"
 ],
 "Eau froide": [
  "Eau"
 ],
 "échine de porc": [
  "Échine de porc"
 ],
 "sucre en morceaux": [
  "Sucre en morceaux"
 ],
 "maïzena": [
  "Maïzena"
 ],
 "jus d'orange": [
  "Jus d'orange"
 ],
 "huile d'arachide": [
  "Huile d'arachide"
 ],
 "Feuilles de chou": [
  "Chou"
 ],
 "Ciboulette chinoise": [
  "Ciboulette chinoise"
 ],
 "Feuillets à raviolis chinois": [
  "Feuilles de raviolis"
 ],
 "Viande hachée de porc": [
  "Porc haché"
 ],
 "Saucisses fumées": [
  "Saucisse fumée"
 ],
 "Piment oiseau": [
  "Piment oiseau"
 ],
 "Persil plat": [
  "Persil plat"
 ]
};

export const CONVERSIONS = { kg: ['g', 1000], l: ['ml', 1000], cl: ['ml', 10], dl: ['ml', 100] };

/** Reconnus pour les recettes existantes, jamais suggérés dans un champ ingrédient. */
export const HIDDEN_INGREDIENTS = ["Béchamel","Nem","Beurre blanc"];

/** Peu courants : proposés après les autres pendant la frappe (« car » doit donner Carotte, pas Carvi). */
export const RARE_INGREDIENTS = ["Radis noir", "Chou-rave", "Chou de Milan", "Pâtisson", "Persil tubéreux", "Cerfeuil tubéreux", "Crosne", "Ortie", "Oseille", "Pourpier", "Pissenlit", "Claytone", "Rhubarbe", "Cassis", "Groseille", "Mûre", "Coing", "Châtaigne", "Carvi", "Sarriette", "Livèche", "Menthe poivrée", "Mélisse séchée", "Tilleul séché", "Camomille séchée", "Feuilles d'ortie séchées", "Racine de pissenlit séchée"];

/** Famille -> variétés. Taper le nom de la famille les propose ; le filtre de recettes les inclut. */
export const FAMILIES = {
 "Pâtes": [
  "Penne",
  "Spaghetti",
  "Rigatoni",
  "Linguine",
  "Tagliatelle",
  "Fusilli",
  "Farfalle",
  "Casarecce",
  "Conchiglie",
  "Macaroni",
  "Coquillette",
  "Torsade",
  "Pâtes de riz"
 ],
 "Riz": [
  "Riz basmati",
  "Riz jasmin",
  "Riz long grain",
  "Riz à risotto",
  "Riz rond"
 ],
 "Semoule": [
  "Semoule complète",
  "Couscous perlé"
 ],
 "Nouilles": [
  "Nouilles chinoises",
  "Nouilles complètes",
  "Nouilles de blé",
  "Nouilles de riz",
  "Nouilles udon",
  "Nouilles plates de riz",
  "Vermicelles",
  "Vermicelles de riz"
 ],
 "Nouilles de riz": [
  "Vermicelles de riz",
  "Nouilles plates de riz"
 ],
 "Tomate": [
  "Tomate cerise",
  "Tomate roma",
  "Tomates en cubes (conserve)",
  "Tomates concassées",
  "Tomates pelées"
 ],
 "Passata": [
  "Tomates concassées"
 ],
 "Huile": [
  "Huile d'olive",
  "Huile de tournesol",
  "Huile de sésame",
  "Huile d'arachide",
  "Huile de colza",
  "Huile de coco"
 ],
 "Sucre": [
  "Cassonade",
  "Sucre en morceaux",
  "Sucre vanillé"
 ],
 "Farine": [
  "Farine de sarrasin"
 ],
 "Fécule": [
  "Maïzena",
  "Fécule de pomme de terre"
 ],
 "Chapelure": [
  "Panko"
 ],
 "Poivre": [
  "Poivre 4 épices"
 ],
 "Sel": [
  "Gros sel"
 ],
 "Curry": [
  "Curry vert",
  "Curry jaune"
 ],
 "Coriandre": [
  "Graines de coriandre"
 ],
 "Beurre": [
  "Beurre allégé",
  "Matière grasse"
 ],
 "Fromage": [
  "Fromage râpé",
  "Fromage frais",
  "Fromage blanc",
  "Fromage à la grecque",
  "Grana Padano",
  "Fromage de chèvre",
  "Fromage bleu",
  "Fromage à tartiner"
 ],
 "Fromage de chèvre": [
  "Chèvre frais",
  "Bûche de chèvre",
  "Bouchées de chèvre au miel"
 ],
 "Piment": [
  "Piment rouge",
  "Piment vert",
  "Piment oiseau",
  "Jalapeño",
  "Purée de piment"
 ],
 "Gingembre": [
  "Purée de gingembre"
 ],
 "Persil": [
  "Persil plat",
  "Persil frisé"
 ],
 "Champignon": [
  "Champignon de Paris",
  "Champignon parfumé",
  "Champignon portobello",
  "Champignons en boîte"
 ],
 "Poivron": [
  "Poivron rouge",
  "Poivron pointu"
 ],
 "Clémentine": [
  "Mandarine"
 ],
 "Pomme de terre": [
  "Pommes de terre grenailles"
 ],
 "Agneau": [
  "Gigot d'agneau",
  "Selle d'agneau"
 ],
 "Porc": [
  "Poitrine de porc",
  "Échine de porc"
 ],
 "Bœuf": [
  "Paleron"
 ],
 "Jambon": [
  "Jambon fumé"
 ],
 "Saucisse": [
  "Saucisse fumée",
  "Chair à saucisse"
 ],
 "Sanglier": [
  "Burger de sanglier"
 ],
 "Cerf haché": [
  "Boulettes de cerf"
 ],
 "Vinaigre": [
  "Vinaigre de vin",
  "Vinaigre balsamique",
  "Vinaigre de cidre",
  "Vinaigre de riz",
  "Vinaigre blanc"
 ],
 "Vinaigre balsamique": [
  "Vinaigre balsamique blanc"
 ],
 "Sauce soja": [
  "Sauce soja sucrée"
 ],
 "Sauce teriyaki": [
  "Sauce yakitori"
 ],
 "Sauce de poisson": [
  "Sauce de poisson vegan"
 ],
 "Sauce tomate": [
  "Coulis de tomate"
 ],
 "Mayonnaise": [
  "Mayonnaise végétale",
  "Mayonnaise au citron et poivre noir"
 ],
 "Moutarde": [
  "Moutarde à l'ancienne"
 ],
 "Blanc de poulet": [
  "Aiguillettes de poulet",
  "Escalope de poulet",
  "Gyros de poulet",
  "Poulet kebab"
 ],
 "Couscous": [
  "Couscous perlé"
 ],
 "Lait de coco": [
  "Crème de coco"
 ],
 "Ciboulette": [
  "Ciboulette chinoise",
  "Ciboulette thaï"
 ],
 "Carotte": [
  "Carotte jaune"
 ],
 "Brocoli": [
  "Brocoli bimi"
 ],
 "Céleri": [
  "Céleri-branche"
 ],
 "Épinards": [
  "Épinards surgelés"
 ],
 "Haricots verts": [
  "Haricots plats"
 ],
 "Amande": [
  "Amandes effilées"
 ]
};
