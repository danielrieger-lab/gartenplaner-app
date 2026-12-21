-- Gartenplaner: eine Tabelle für alle Datensätze, Zugriff ohne Anmeldung, aber nur mit Garten-Schlüssel.
-- Die App schickt den Schlüssel als Header "x-garten-key"; hier liegt nur sein Hash.
-- Einmal im Supabase-Dashboard unter "SQL Editor" ausführen.

create schema if not exists garten_private;
revoke all on schema garten_private from public;

create table garten_private.access (key_hash text primary key);
insert into garten_private.access (key_hash) values ('895f24295a7ad1d82c7cfd9e2a6fe70baeeab19faa3b42ba53640b18fa4ebdda');

create function garten_private.has_access() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from garten_private.access
    where key_hash = encode(
      sha256(convert_to(coalesce(
        nullif(current_setting('request.headers', true), '')::json ->> 'x-garten-key', ''), 'UTF8')),
      'hex')
  );
$$;
revoke all on function garten_private.has_access() from public;
grant usage on schema garten_private to anon;
grant execute on function garten_private.has_access() to anon;

create table public.garten_records (
  id text primary key,
  kind text not null check (kind in ('plot', 'season', 'item', 'planting')),
  data jsonb not null,
  deleted boolean not null default false,
  changed_at bigint not null,                              -- Zeitpunkt der Änderung auf dem Gerät (ms)
  server_at timestamptz not null default clock_timestamp() -- Lesezeichen für den Abgleich
);
create index garten_records_server_at on public.garten_records (server_at, id);

-- Die neuere Änderung gewinnt; veraltete Stände eines Geräts werden übergangen.
create function garten_private.before_write() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.changed_at <= old.changed_at then
    return null;
  end if;
  new.server_at := clock_timestamp();
  return new;
end;
$$;
create trigger garten_records_before_write
  before insert or update on public.garten_records
  for each row execute function garten_private.before_write();

alter table public.garten_records enable row level security;
revoke all on public.garten_records from anon, authenticated;
grant select, insert, update on public.garten_records to anon;

create policy garten_select on public.garten_records for select to anon
  using ((select garten_private.has_access()));
create policy garten_insert on public.garten_records for insert to anon
  with check ((select garten_private.has_access()));
create policy garten_update on public.garten_records for update to anon
  using ((select garten_private.has_access()))
  with check ((select garten_private.has_access()));
