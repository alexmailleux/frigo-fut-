-- ----------------------------------------------------------------------------
-- v0.6 : bibliothèque de recettes (anciennement js/recipes-data.js)
-- Lecture : tout le monde (mode local sans compte compris).
-- Modification depuis l'app : membres du foyer Mailleux uniquement.
-- Ajouts et retraits : par SQL (lots), après accord d'Alex.
-- ----------------------------------------------------------------------------
create table if not exists library_recipes (
  id text primary key,
  number int,
  title text not null,
  subtitle text,
  base_servings int not null,
  prep_minutes int,
  difficulty text default 'Facile',
  kcal int,
  tags text[] default '{}',
  emoji text default '🍽️',
  source text,
  source_url text,
  ingredients jsonb not null default '[]',
  steps jsonb not null default '[]',
  review_notes text[] not null default '{}', -- notes « à revoir » (ex-_aRevoir), pour les lots R
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);
alter table library_recipes enable row level security;

drop policy if exists "library_recipes_read" on library_recipes;
create policy "library_recipes_read" on library_recipes
  for select to anon, authenticated using (true);

drop policy if exists "library_recipes_update" on library_recipes;
create policy "library_recipes_update" on library_recipes
  for update to authenticated
  using (my_family_id() = 'cadcaa19-52b7-4e26-ba7b-c94a060415a0'::uuid)
  with check (my_family_id() = 'cadcaa19-52b7-4e26-ba7b-c94a060415a0'::uuid);

create or replace function library_recipes_touch() returns trigger
language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists library_recipes_touch on library_recipes;
create trigger library_recipes_touch before update on library_recipes
  for each row execute function library_recipes_touch();
