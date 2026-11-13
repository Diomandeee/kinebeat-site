-- Dancemaxing waitlist. Lives on the Supabase project "Brews With Beats" (ref hlwdbwounhtqzpsrcult,
-- org Buf Barista, us-east-2), in its own schema so nothing else there can see it. (The "Motion"
-- project was the first pick; its 2 GB disk was full and Postgres down on 2026-11-13.)
--
-- Who can touch it:
--   * The schema is not exposed through the REST API and anon/authenticated have no grants on it.
--   * The site's function (api/waitlist.js) calls public.dancemaxing_waitlist_join with the
--     service-role key. Only service_role may execute it.
--   * Mohamed reads and exports with tools/waitlist.py (Supabase Management API, his CLI token)
--     or the Supabase dashboard, Table Editor, schema "dancemaxing".
--
-- env separates real signups (production, dancemaxing.com) from preview deployments, so a test
-- signup on a preview never shows up in the real list. Every read in tools/waitlist.py defaults to
-- production.
--
-- Idempotent: safe to run again.

create schema if not exists dancemaxing;
revoke all on schema dancemaxing from public;
revoke all on schema dancemaxing from anon, authenticated;
grant usage on schema dancemaxing to service_role;

create table if not exists dancemaxing.waitlist (
  id            bigint generated always as identity primary key,
  env           text not null default 'production' check (env in ('production', 'preview', 'development')),
  email         text not null check (char_length(email) <= 254),
  email_norm    text not null,
  handle        text check (handle is null or handle ~ '^[a-z0-9._]{1,30}$'),
  source        text check (source is null or char_length(source) <= 40),
  signups       integer not null default 1,          -- times this email was entered (duplicates add 1)
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  -- Waves: who gets the TestFlight link and when. Set by tools/waitlist.py wave, never by the site.
  wave          integer check (wave is null or wave > 0),
  invited_at    timestamptz,
  status        text not null default 'waiting' check (status in ('waiting', 'invited', 'joined', 'removed')),
  note          text,
  unique (env, email_norm)
);
alter table dancemaxing.waitlist enable row level security;   -- no policies: only service_role and the owner

-- Two optional questions (added 2026-11-13): who they are, and what they would make with it.
alter table dancemaxing.waitlist add column if not exists role text
  check (role is null or role in ('dancer', 'fitness', 'creator', 'studio', 'curious'));
alter table dancemaxing.waitlist add column if not exists make text
  check (make is null or char_length(make) <= 280);

-- One row per attempt, keyed by a salted hash of the IP (never the IP itself). Kept 2 days.
create table if not exists dancemaxing.waitlist_attempts (
  id       bigint generated always as identity primary key,
  ip_hash  text not null check (char_length(ip_hash) between 16 and 128),
  at       timestamptz not null default now()
);
create index if not exists waitlist_attempts_ip_at on dancemaxing.waitlist_attempts (ip_hash, at desc);
create index if not exists waitlist_attempts_at on dancemaxing.waitlist_attempts (at);
alter table dancemaxing.waitlist_attempts enable row level security;

revoke all on all tables in schema dancemaxing from public, anon, authenticated;
grant select, insert, update, delete on all tables in schema dancemaxing to service_role;

-- The only door in. Returns {"status": "joined" | "already" | "rate_limited" | "invalid"}.
drop function if exists public.dancemaxing_waitlist_join(text, text, text, text, text);
create or replace function public.dancemaxing_waitlist_join(
  p_email   text,
  p_handle  text,
  p_source  text,
  p_ip_hash text,
  p_env     text default 'production',
  p_role    text default null,
  p_make    text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email  text := btrim(coalesce(p_email, ''));
  v_norm   text := lower(btrim(coalesce(p_email, '')));
  v_handle text := lower(btrim(coalesce(p_handle, '')));
  v_source text := nullif(left(regexp_replace(lower(coalesce(p_source, '')), '[^a-z0-9._-]', '', 'g'), 40), '');
  v_env    text := coalesce(nullif(p_env, ''), 'production');
  v_role   text := nullif(lower(btrim(coalesce(p_role, ''))), '');
  v_make   text := nullif(btrim(regexp_replace(coalesce(p_make, ''), '[[:cntrl:]]+', ' ', 'g')), '');
  v_recent integer;
  v_flood  integer;
  v_new    boolean;
begin
  if v_env not in ('production', 'preview', 'development') then v_env := 'development'; end if;
  if p_ip_hash is null or char_length(p_ip_hash) not between 16 and 128 then
    return jsonb_build_object('status', 'invalid', 'field', 'request');
  end if;

  -- Rate limits: 6 tries an hour from one address, 400 in ten minutes from everyone.
  select count(*) into v_recent from dancemaxing.waitlist_attempts
    where ip_hash = p_ip_hash and at > now() - interval '1 hour';
  select count(*) into v_flood from dancemaxing.waitlist_attempts
    where at > now() - interval '10 minutes';
  if v_recent >= 6 or v_flood >= 400 then
    return jsonb_build_object('status', 'rate_limited');
  end if;
  insert into dancemaxing.waitlist_attempts (ip_hash) values (p_ip_hash);
  delete from dancemaxing.waitlist_attempts where at < now() - interval '2 days';

  if char_length(v_email) > 254
     or v_norm !~ '^[a-z0-9.!#$%&''*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$'
     or v_norm !~ '\.[a-z]{2,}$' then
    return jsonb_build_object('status', 'invalid', 'field', 'email');
  end if;

  -- Handle: accept "@name", "name", or a profile link; keep just the name.
  v_handle := regexp_replace(v_handle, '^https?://(www\.)?(instagram\.com|tiktok\.com)/', '');
  v_handle := regexp_replace(v_handle, '[/?#].*$', '');
  v_handle := ltrim(v_handle, '@');
  if v_handle = '' then
    v_handle := null;
  elsif v_handle !~ '^[a-z0-9._]{1,30}$' then
    return jsonb_build_object('status', 'invalid', 'field', 'handle');
  end if;

  if v_role is not null and v_role not in ('dancer', 'fitness', 'creator', 'studio', 'curious') then
    return jsonb_build_object('status', 'invalid', 'field', 'role');
  end if;
  if v_make is not null and char_length(v_make) > 280 then
    v_make := left(v_make, 280);
  end if;

  insert into dancemaxing.waitlist as w (env, email, email_norm, handle, source, role, make)
    values (v_env, v_email, v_norm, v_handle, v_source, v_role, v_make)
  on conflict (env, email_norm) do update
    set signups    = w.signups + 1,
        handle     = coalesce(excluded.handle, w.handle),
        role       = coalesce(excluded.role, w.role),
        make       = coalesce(excluded.make, w.make),
        updated_at = now()
  returning (xmax = 0) into v_new;

  return jsonb_build_object('status', case when v_new then 'joined' else 'already' end);
end;
$$;

revoke all on function public.dancemaxing_waitlist_join(text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.dancemaxing_waitlist_join(text, text, text, text, text, text, text) to service_role;

comment on table dancemaxing.waitlist is 'Dancemaxing early access list from dancemaxing.com. Email, optional IG/TikTok handle, optional role and what they would make; kept to invite people in waves. See privacy page.';

-- Read side for the site's admin export (api/waitlist-export.js). service_role only.
drop function if exists public.dancemaxing_waitlist_export(text);
create or replace function public.dancemaxing_waitlist_export(p_env text default 'production')
returns table (
  id bigint, created_at timestamptz, email text, handle text, role text, make text, source text, signups integer,
  wave integer, invited_at timestamptz, status text, note text
)
language sql
security definer
set search_path = ''
stable
as $$
  select id, created_at, email, handle, role, make, source, signups, wave, invited_at, status, note
  from dancemaxing.waitlist where env = p_env order by created_at asc;
$$;
revoke all on function public.dancemaxing_waitlist_export(text) from public, anon, authenticated;
grant execute on function public.dancemaxing_waitlist_export(text) to service_role;
