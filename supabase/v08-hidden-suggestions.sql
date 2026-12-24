-- v0.8 — Recettes « Ne plus proposer » dans les suggestions de la semaine, partagées par le foyer.
-- Ajoute une table ; ne modifie aucune donnée existante. Peut être rejoué sans risque.
begin;

create table if not exists hidden_suggestions (
  family_id uuid not null references families(id) on delete cascade,
  recipe_id text not null,
  created_at timestamptz not null default now(),
  primary key (family_id, recipe_id)
);

alter table hidden_suggestions replica identity full;
alter table hidden_suggestions enable row level security;

drop policy if exists "hidden_suggestions_family" on hidden_suggestions;
create policy "hidden_suggestions_family" on hidden_suggestions for all
  using (family_id = my_family_id())
  with check (family_id = my_family_id());

-- synchronisation entre les téléphones
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'hidden_suggestions'
  ) then
    alter publication supabase_realtime add table hidden_suggestions;
  end if;
end $$;

commit;
