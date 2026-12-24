-- Remplacer temporairement un ingrédient d'une recette de la semaine.
-- Ajoute une colonne vide ; ne modifie aucune donnée existante. Peut être rejoué sans risque.
-- La version déjà en ligne ignore cette colonne et la conserve quand elle change les portions.
alter table public.weekly_selections
  add column if not exists swaps jsonb not null default '[]';
