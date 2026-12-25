-- v0.10 — À exécuter au moment du « publie », après accord d’Alex. PAS encore appliqué.
-- Les plats déjà dans la semaine repartent à zéro : rien n'est déduit rétroactivement.
update weekly_selections set created_at = now();
update week_ideas set created_at = now();
