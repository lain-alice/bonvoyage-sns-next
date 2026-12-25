-- 실제 Supabase 프로젝트에는 처음부터 있는 것들(역할, auth/storage 스키마)을 로컬 DB에 만든다.
-- 로컬 서버가 schema.sql보다 먼저 실행한다. Supabase SQL Editor에서는 실행하지 말 것.

-- 역할: 로그인 전(anon), 로그인 후(authenticated). RLS 정책의 "to authenticated"가 이 역할이다.
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin noinherit;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin noinherit;
  end if;
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
end $$;

grant usage on schema public to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on sequences to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated;

-- 인증 -----------------------------------------------------
create schema if not exists auth;
grant usage on schema auth to anon, authenticated;

create table if not exists auth.users (
  id                  uuid primary key default gen_random_uuid(),
  email               text not null unique,
  encrypted_password  text not null,
  raw_user_meta_data  jsonb not null default '{}',
  created_at          timestamptz not null default now(),
  last_sign_in_at     timestamptz
);

create table if not exists auth.sessions (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade,
  refresh_token  text not null unique
);

-- 요청을 보낸 사용자의 id. 서버가 요청마다 request.jwt.claims에 토큰 내용을 넣어 준다.
create or replace function auth.uid()
returns uuid
language sql
stable
as $$
  select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid
$$;

-- 파일 저장소 (파일 내용은 디스크에, 정보와 권한은 여기에) ----
create schema if not exists storage;
grant usage on schema storage to anon, authenticated;

create table if not exists storage.buckets (
  id                  text primary key,
  name                text not null unique,
  public              boolean not null default false,
  file_size_limit     bigint,
  allowed_mime_types  text[]
);

create table if not exists storage.objects (
  id             uuid primary key default gen_random_uuid(),
  bucket_id      text not null references storage.buckets (id),
  name           text not null,
  mime_type      text not null,
  cache_control  text not null,
  unique (bucket_id, name)
);
alter table storage.objects enable row level security;
grant select, insert, update, delete on storage.objects to anon, authenticated;

create or replace function storage.foldername(name text)
returns text[]
language sql
immutable
as $$
  select (string_to_array(name, '/'))[1 : cardinality(string_to_array(name, '/')) - 1]
$$;

-- 실시간 알림: 바뀐 행을 여기에 적어 두면 서버가 꺼내서 구독자에게 보낸다. ----
create schema if not exists realtime_local;

create table if not exists realtime_local.changes (
  id          bigint generated always as identity primary key,
  table_name  text not null,
  type        text not null,
  record      jsonb,
  old_record  jsonb
);
truncate realtime_local.changes;

create or replace function realtime_local.record_change()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into realtime_local.changes (table_name, type, record, old_record)
  values (
    tg_table_name,
    tg_op,
    case when tg_op <> 'DELETE' then to_jsonb(new) end,
    case when tg_op <> 'INSERT' then to_jsonb(old) end
  );
  return null;
end;
$$;
