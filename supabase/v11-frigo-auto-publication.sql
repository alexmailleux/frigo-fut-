-- v0.10 — Jamais appliqué : la semaine était vide à la mise en ligne du 26/12/2026, rien à remettre à zéro.
-- Les plats déjà dans la semaine repartent à zéro : rien n'est déduit rétroactivement.
update weekly_selections set created_at = now();
update week_ideas set created_at = now();
