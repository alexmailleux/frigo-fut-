-- ============================================================================
-- Schéma "Nos Repas" — à exécuter dans Supabase > SQL Editor
-- (Project > SQL Editor > New query > coller tout ce fichier > Run)
--
-- Ce fichier est conçu pour être rejoué sans risque à chaque mise à jour de
-- l'app : les tables ne sont créées que si elles n'existent pas encore, les
-- policies sont supprimées puis recréées, et l'ajout au flux temps réel est
-- ignoré s'il a déjà été fait. Tu peux donc toujours coller le fichier en
-- entier, même si tu en as déjà exécuté une version précédente.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Familles (foyers partagés)
-- ----------------------------------------------------------------------------
create table if not exists families (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text unique not null,
  created_by uuid references auth.users(id),
  created_at timestamptz default now()
);

-- ----------------------------------------------------------------------------
-- Profils (infos du compte + rattachement à une famille)
-- ----------------------------------------------------------------------------
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text,
  last_name text,
  email text,
  birthdate date,
  family_id uuid references families(id) on delete set null,
  created_at timestamptz default now()
);

-- ----------------------------------------------------------------------------
-- Sélection de recettes de la semaine (par famille)
-- ----------------------------------------------------------------------------
create table if not exists weekly_selections (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references families(id) on delete cascade,
  recipe_id text not null,
  servings int not null default 2,
  swaps jsonb not null default '[]',  -- ingrédients remplacés pour cette fois (supabase/v10-swaps.sql)
  added_by uuid references auth.users(id),
  created_at timestamptz default now(),
  unique(family_id, recipe_id)
);

-- ----------------------------------------------------------------------------
-- Ajustements manuels de la liste de courses (retraits + ajouts)
-- ----------------------------------------------------------------------------
create table if not exists list_overrides (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references families(id) on delete cascade,
  item_key text not null,
  action text not null check (action in ('removed','manual')),
  name text,
  qty numeric,
  unit text,
  created_at timestamptz default now(),
  unique(family_id, item_key)
);

-- ----------------------------------------------------------------------------
-- Stock réel du Frigo : ce qui a été acheté et n'a pas encore été utilisé
-- (une ligne par ingrédient). Alimenté par "acheter" côté liste de courses
-- (cumulatif) et décrémenté par "cuisinée" côté Ma semaine.
-- (Remplace l'ancienne table "checked_items" d'une version précédente : ne
-- reflétait qu'un coche binaire, sans quantité réelle.)
-- ----------------------------------------------------------------------------
drop table if exists checked_items cascade;

create table if not exists fridge_items (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references families(id) on delete cascade,
  item_key text not null,
  name text not null,
  unit text,
  qty numeric not null default 0,
  created_at timestamptz default now(),
  unique(family_id, item_key)
);
-- v0.10 (supabase/v11-frigo-auto.sql) : dernier achat ou confirmation, produit congelé.
alter table fridge_items add column if not exists seen_at timestamptz not null default now();
alter table fridge_items add column if not exists frozen boolean not null default false;

-- ----------------------------------------------------------------------------
-- Recettes personnelles (écrites à la main ou importées depuis une URL)
-- ----------------------------------------------------------------------------
create table if not exists custom_recipes (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references families(id) on delete cascade,
  title text not null,
  subtitle text,
  base_servings int not null default 2,
  prep_minutes int,
  difficulty text default 'Facile',
  kcal int,
  tags text[] default '{}',
  emoji text default '🍽️',
  source_url text,
  ingredients jsonb not null default '[]',
  steps jsonb not null default '[]',
  created_by uuid references auth.users(id),
  created_at timestamptz default now()
);

-- ----------------------------------------------------------------------------
-- Modifications apportées aux recettes de la bibliothèque de base (celles-ci
-- restent en lecture seule côté code : une modification crée une "surcouche"
-- par famille, réversible, sans toucher à la bibliothèque d'origine)
-- ----------------------------------------------------------------------------
create table if not exists recipe_overrides (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references families(id) on delete cascade,
  recipe_id text not null,
  title text,
  subtitle text,
  base_servings int,
  prep_minutes int,
  difficulty text,
  kcal int,
  tags text[],
  emoji text,
  ingredients jsonb,
  steps jsonb,
  created_at timestamptz default now(),
  unique(family_id, recipe_id)
);

-- ----------------------------------------------------------------------------
-- Quantités modifiées à la main par l'utilisateur : sert à la fois à
-- corriger/ajuster la quantité d'un ingrédient dans la liste de courses, et
-- à indiquer la taille réelle d'un contenant acheté (fromage râpé, boîte de
-- conserve...) pour calculer le reste dans l'onglet Restes.
-- (Remplace l'ancienne table "package_sizes" d'une version précédente.)
-- ----------------------------------------------------------------------------
drop table if exists package_sizes cascade;

create table if not exists quantity_overrides (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references families(id) on delete cascade,
  item_key text not null,
  qty numeric not null,
  unit text not null,
  created_at timestamptz default now(),
  unique(family_id, item_key)
);

-- ----------------------------------------------------------------------------
-- Recettes marquées comme favorites (étoile), partagées par toute la famille.
-- ----------------------------------------------------------------------------
create table if not exists favorites (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references families(id) on delete cascade,
  recipe_id text not null,
  created_at timestamptz default now(),
  unique(family_id, recipe_id)
);

-- Idées vide-frigo ajoutées à la semaine (v0.5.1). Contrairement aux recettes,
-- la même idée peut être ajoutée plusieurs fois : pas de contrainte unique.
-- "items" = ingrédients retenus : [{ key, name, unit, qty }].
-- ----------------------------------------------------------------------------
create table if not exists week_ideas (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references families(id) on delete cascade,
  template_id text not null,
  items jsonb not null default '[]'::jsonb,
  added_by uuid references auth.users(id),
  created_at timestamptz default now()
);
create index if not exists week_ideas_family_idx on week_ideas (family_id);
alter table week_ideas replica identity full;

-- ============================================================================
-- Row Level Security : chacun ne voit/modifie que les données de sa famille
-- ============================================================================
alter table families enable row level security;
alter table profiles enable row level security;
alter table weekly_selections enable row level security;
alter table list_overrides enable row level security;
alter table fridge_items enable row level security;
alter table custom_recipes enable row level security;
alter table recipe_overrides enable row level security;
alter table quantity_overrides enable row level security;
alter table favorites enable row level security;
alter table week_ideas enable row level security;

-- Fonction utilitaire : renvoie l'id de famille de la personne connectée.
-- SECURITY DEFINER est indispensable ici : sans ça, la policy "profiles_select"
-- (plus bas) qui l'utilise finirait par se ré-évaluer elle-même à l'infini
-- (elle a besoin de lire "profiles" pour savoir si on a le droit de lire
-- "profiles"). En SECURITY DEFINER, cette fonction s'exécute avec les droits
-- de son propriétaire (qui contourne le RLS), ce qui casse la boucle.
create or replace function my_family_id()
returns uuid
language sql
security definer
stable
set search_path = public
as $$
  select family_id from profiles where id = auth.uid();
$$;

-- profiles -------------------------------------------------------------------
drop policy if exists "profiles_select" on profiles;
create policy "profiles_select" on profiles for select
  using (id = auth.uid() or family_id = my_family_id());

drop policy if exists "profiles_insert_own" on profiles;
create policy "profiles_insert_own" on profiles for insert
  with check (id = auth.uid());

drop policy if exists "profiles_update_own" on profiles;
create policy "profiles_update_own" on profiles for update
  using (id = auth.uid());

-- families ---------------------------------------------------------------
drop policy if exists "families_select_own" on families;
create policy "families_select_own" on families for select
  using (id = my_family_id() or created_by = auth.uid());

drop policy if exists "families_insert_own" on families;
create policy "families_insert_own" on families for insert
  with check (created_by = auth.uid());

-- weekly_selections / list_overrides / fridge_items / custom_recipes /
-- recipe_overrides / quantity_overrides : même règle pour toutes — chaque
-- membre de la famille peut tout lire/écrire sur les données de SA famille.
drop policy if exists "weekly_selections_family" on weekly_selections;
create policy "weekly_selections_family" on weekly_selections for all
  using (family_id = my_family_id())
  with check (family_id = my_family_id());

drop policy if exists "list_overrides_family" on list_overrides;
create policy "list_overrides_family" on list_overrides for all
  using (family_id = my_family_id())
  with check (family_id = my_family_id());

drop policy if exists "fridge_items_family" on fridge_items;
create policy "fridge_items_family" on fridge_items for all
  using (family_id = my_family_id())
  with check (family_id = my_family_id());

drop policy if exists "custom_recipes_family" on custom_recipes;
create policy "custom_recipes_family" on custom_recipes for all
  using (family_id = my_family_id())
  with check (family_id = my_family_id());

drop policy if exists "recipe_overrides_family" on recipe_overrides;
create policy "recipe_overrides_family" on recipe_overrides for all
  using (family_id = my_family_id())
  with check (family_id = my_family_id());

drop policy if exists "quantity_overrides_family" on quantity_overrides;
create policy "quantity_overrides_family" on quantity_overrides for all
  using (family_id = my_family_id())
  with check (family_id = my_family_id());

drop policy if exists "favorites_family" on favorites;
create policy "favorites_family" on favorites for all
  using (family_id = my_family_id())
  with check (family_id = my_family_id());

drop policy if exists "week_ideas_family" on week_ideas;
create policy "week_ideas_family" on week_ideas for all
  using (family_id = my_family_id())
  with check (family_id = my_family_id());

-- ============================================================================
-- Ingrédients ajoutés par l'utilisateur (v0.5.2) : un ingrédient absent du
-- référentiel doit être classé (rayon + 1 à 3 unités) avant d'être utilisé.
-- Partagés par toute la famille.
-- ============================================================================
create table if not exists custom_ingredients (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references families(id) on delete cascade,
  name text not null,
  rayon text not null check (rayon in ('Fruits & légumes','Viandes & poissons','Produits laitiers & œufs','Épicerie & féculents','Autres')),
  units text[] not null check (cardinality(units) between 1 and 3),
  created_at timestamptz default now(),
  unique (family_id, name)
);
create index if not exists custom_ingredients_family_idx on custom_ingredients (family_id);
alter table custom_ingredients replica identity full;
alter table custom_ingredients enable row level security;
drop policy if exists "custom_ingredients_family" on custom_ingredients;
create policy "custom_ingredients_family" on custom_ingredients for all
  using (family_id = my_family_id())
  with check (family_id = my_family_id());

-- ============================================================================
-- Journal des cuissons (v0.5.4) : une ligne par clic « 🍳 Cuisiné ». Le nombre
-- de fois, la dernière date et les statistiques par période en sont déduits.
-- kind = 'recipe' (ref_id = id de la recette) ou 'idea' (ref_id = id du gabarit).
-- ============================================================================
create table if not exists cooked_log (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  kind text not null check (kind in ('recipe','idea')),
  ref_id text not null,
  cooked_at timestamptz not null default now()
);
-- v0.10 : de quoi annuler une déduction automatique (vide dès qu'on a répondu à « Cuisiné ? »).
alter table cooked_log add column if not exists auto_undo jsonb;
create index if not exists cooked_log_family_idx on cooked_log (family_id);
alter table cooked_log replica identity full;
alter table cooked_log enable row level security;
drop policy if exists "cooked_log_family" on cooked_log;
create policy "cooked_log_family" on cooked_log for all
  using (family_id = my_family_id())
  with check (family_id = my_family_id());

-- ============================================================================
-- Réglages du foyer (v0.5.5, migration v055_family_settings) : une ligne par
-- famille. default_servings = portions proposées à l'ouverture d'une recette
-- (null = « Selon la recette »). Table séparée plutôt qu'une colonne de
-- families : families n'a pas de policy de mise à jour (nom, code d'invitation).
-- ============================================================================
create table if not exists family_settings (
  family_id uuid primary key references families(id) on delete cascade,
  default_servings int check (default_servings between 1 and 12),
  updated_at timestamptz not null default now()
);
alter table family_settings replica identity full;
alter table family_settings enable row level security;
drop policy if exists "family_settings_family" on family_settings;
create policy "family_settings_family" on family_settings for all
  using (family_id = my_family_id())
  with check (family_id = my_family_id());

-- ============================================================================
-- v0.8 (supabase/v08-hidden-suggestions.sql) : recettes « Ne plus proposer » dans
-- les suggestions de la semaine.
-- ============================================================================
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

-- ============================================================================
-- v0.9 (supabase/v09-push.sql) : téléphones abonnés aux notifications de courses.
-- Chacun ne voit que ses propres abonnements ; l'envoi passe par la fonction
-- serveur supabase/functions/notify-list.
-- ============================================================================
create table if not exists public.push_subscriptions (
  endpoint   text primary key check (endpoint like 'https://%'),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  p256dh     text not null,
  auth_key   text not null,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;
grant select, insert, update, delete on public.push_subscriptions to authenticated;
grant select, delete on public.push_subscriptions to service_role;
drop policy if exists push_subscriptions_own on public.push_subscriptions;
create policy push_subscriptions_own on public.push_subscriptions
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ============================================================================
-- Fonction pour rejoindre une famille via son code d'invitation
-- (SECURITY DEFINER : nécessaire pour pouvoir chercher le code sans exposer
-- la table families à une lecture publique)
-- ============================================================================
create or replace function join_family(code text)
returns families
language plpgsql
security definer
set search_path = public
as $$
declare
  fam families;
begin
  select * into fam from families where invite_code = upper(code);
  if fam.id is null then
    raise exception 'Code invalide';
  end if;
  update profiles set family_id = fam.id where id = auth.uid();
  return fam;
end;
$$;

-- ============================================================================
-- Realtime : active la réplication temps réel sur les tables partagées
-- (permet à l'app des deux téléphones de se synchroniser instantanément)
-- Le bloc DO évite l'erreur "relation is already member of publication" si
-- tu rejoues ce script après une première exécution.
-- ============================================================================
do $$
declare
  t text;
begin
  foreach t in array array[
    'weekly_selections', 'list_overrides', 'fridge_items',
    'custom_recipes', 'recipe_overrides', 'quantity_overrides', 'favorites',
    'week_ideas', 'custom_ingredients', 'cooked_log', 'family_settings', 'hidden_suggestions'
  ]
  loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table %I', t);
    end if;
  end loop;
end $$;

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
