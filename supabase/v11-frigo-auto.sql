-- v0.10 — Le Frigo se tient tout seul. Appliqué le 25/12/2026 (accord d’Alex).
-- À n'exécuter qu'une fois : le « update » remettrait sinon les dates de confirmation à zéro.

-- date du dernier achat ou de la dernière confirmation
alter table fridge_items add column seen_at timestamptz not null default now();
-- produit congelé ou non
alter table fridge_items add column frozen boolean not null default false;
-- les lignes déjà là gardent leur date de saisie
update fridge_items set seen_at = coalesce(created_at, seen_at);
-- de quoi annuler une déduction automatique
alter table cooked_log add column auto_undo jsonb;
