-- v0.9 — Notifications push : table des téléphones abonnés.
-- À exécuter une seule fois. Aucune table existante n'est modifiée.
-- Annulation : drop table public.push_subscriptions;
begin;
create table public.push_subscriptions (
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
create policy push_subscriptions_own on public.push_subscriptions
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
commit;
