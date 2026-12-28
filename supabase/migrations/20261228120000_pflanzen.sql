-- Pflanzendaten: liegen in der Datenbank statt in der App. Zugriff wie bei garten_records nur mit Garten-Schlüssel.
-- Einmal im Supabase-Dashboard unter "SQL Editor" ausführen.

create table public.garten_plants (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default clock_timestamp() -- daran erkennt die App neue Daten
);

create function garten_private.touch_plant() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end;
$$;
create trigger garten_plants_touch
  before insert or update on public.garten_plants
  for each row execute function garten_private.touch_plant();

alter table public.garten_plants enable row level security;
revoke all on public.garten_plants from anon, authenticated;
grant select, insert, update on public.garten_plants to anon;

create policy garten_plants_select on public.garten_plants for select to anon
  using ((select garten_private.has_access()));
create policy garten_plants_insert on public.garten_plants for insert to anon
  with check ((select garten_private.has_access()));
create policy garten_plants_update on public.garten_plants for update to anon
  using ((select garten_private.has_access()))
  with check ((select garten_private.has_access()));
