-- Bon Voyage! Supabase 스키마
-- Supabase 대시보드 > SQL Editor에 전체를 붙여넣고 Run 하세요.
-- 여러 번 실행해도 안전하도록 작성되어 있습니다.
-- (처음 설치할 때와, 이전 버전 스키마에서 업그레이드할 때 모두 이 파일 하나로 됩니다.)

-- =========================================================
-- 1. profiles 테이블 (공개 프로필: 닉네임, 프로필 사진)
--    auth.users의 user_metadata는 본인 것만 읽을 수 있어서,
--    다른 사람 글에 닉네임/프사를 보여주려면 공개용 테이블이 필요하다.
-- =========================================================
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  username    text not null,  -- 형식과 중복 규칙은 아래 1-1에서 추가
  avatar_url  text,
  updated_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles: 로그인 사용자 조회" on public.profiles;
create policy "profiles: 로그인 사용자 조회"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "profiles: 본인 프로필 수정" on public.profiles;
create policy "profiles: 본인 프로필 수정"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- insert 정책은 일부러 만들지 않는다. 프로필은 아래 트리거만 만들 수 있다.

-- 회원가입하면 프로필을 자동으로 만드는 트리거
-- (회원가입 때 넘긴 options.data.username이 raw_user_meta_data에 들어 있다)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, username, avatar_url)
  values (
    new.id,
    -- 닉네임 없이 가입하면 겹치지 않는 기본 닉네임을 만든다. (예: 여행자_1a2b3c4d5e6f)
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'username'), ''), '여행자_' || left(replace(new.id::text, '-', ''), 12)),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 트리거를 만들기 전에 가입한 기존 사용자들의 프로필 채우기
insert into public.profiles (id, username, avatar_url)
select
  id,
  coalesce(nullif(trim(raw_user_meta_data ->> 'username'), ''), '여행자_' || left(replace(id::text, '-', ''), 12)),
  raw_user_meta_data ->> 'avatar_url'
from auth.users
on conflict (id) do nothing;

-- ---------------------------------------------------------
-- 1-1. 닉네임 규칙: 2~20자, 한글/영문/숫자/밑줄, 중복 금지
--      (lib/schemas.ts의 usernameSchema와 같게 유지)
--      규칙에 맞지 않는 닉네임이 이미 있으면 여기서 에러가 나고 멈춘다.
--      아래 쿼리로 찾아서 고친 뒤 다시 실행하면 된다.
--
--      select id, username from public.profiles
--      where username !~ '^[가-힣A-Za-z0-9_]{2,20}$'
--         or lower(username) in (
--           select lower(username) from public.profiles
--           group by lower(username) having count(*) > 1
--         );
-- ---------------------------------------------------------

-- 예전 기본 닉네임은 공백이 있고 서로 겹치므로 새 기본 닉네임으로 바꾼다.
update public.profiles
set username = '여행자_' || left(replace(id::text, '-', ''), 12)
where username = '이름 없는 여행자';

alter table public.profiles drop constraint if exists profiles_username_check;
alter table public.profiles add constraint profiles_username_check
  check (username ~ '^[가-힣A-Za-z0-9_]{2,20}$');

-- lower()로 비교해서 Alice와 alice도 같은 닉네임으로 본다.
create unique index if not exists profiles_username_lower_key
  on public.profiles (lower(username));

-- 가입 화면에서 닉네임을 쓸 수 있는지 확인하는 함수.
-- 로그인 전에는 profiles를 읽을 수 없으므로, security definer로 가능 여부(true/false)만 알려준다.
create or replace function public.is_username_available(name text)
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select not exists (
    select 1 from public.profiles where lower(username) = lower(trim(name))
  );
$$;

revoke execute on function public.is_username_available(text) from public;
grant execute on function public.is_username_available(text) to anon, authenticated;

-- =========================================================
-- 2. posts 테이블
--    작성자 닉네임은 저장하지 않고, 조회할 때 profiles와 조인한다.
--    → 닉네임을 바꾸면 예전 글에도 바로 반영된다.
-- =========================================================
create table if not exists public.posts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid()
                references auth.users (id) on delete cascade,
  post        text not null check (char_length(post) between 1 and 800),
  photo       text,
  created_at  timestamptz not null default now()
);

-- 이전 버전 스키마에서 업그레이드하는 경우: 닉네임 복사본 컬럼 제거
alter table public.posts drop column if exists username;

-- posts → profiles 외래 키. 이게 있어야
-- supabase.from("posts").select("*, profiles(...)")로 작성자 프로필을 함께 가져올 수 있다.
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'posts_user_id_profiles_fkey'
  ) then
    alter table public.posts
      add constraint posts_user_id_profiles_fkey
      foreign key (user_id) references public.profiles (id) on delete cascade;
  end if;
end $$;

-- 타임라인(최신순), 프로필(내 글 최신순) 조회용 인덱스
create index if not exists posts_created_at_idx
  on public.posts (created_at desc);
create index if not exists posts_user_id_created_at_idx
  on public.posts (user_id, created_at desc);

-- =========================================================
-- 3. posts RLS (Firebase 보안 규칙에 해당)
--    RLS를 켜면 아래 정책으로 허용한 것 외에는 전부 막힙니다.
-- =========================================================
alter table public.posts enable row level security;

-- 로그인한 사용자는 모든 글을 볼 수 있음
drop policy if exists "posts: 로그인 사용자 조회" on public.posts;
create policy "posts: 로그인 사용자 조회"
  on public.posts for select
  to authenticated
  using (true);

-- 본인 이름으로만 글 작성 가능
drop policy if exists "posts: 본인 글 작성" on public.posts;
create policy "posts: 본인 글 작성"
  on public.posts for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- 본인 글만 수정 가능 (작성자를 다른 사람으로 바꾸는 것도 막음)
drop policy if exists "posts: 본인 글 수정" on public.posts;
create policy "posts: 본인 글 수정"
  on public.posts for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 본인 글만 삭제 가능
drop policy if exists "posts: 본인 글 삭제" on public.posts;
create policy "posts: 본인 글 삭제"
  on public.posts for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- =========================================================
-- 4. Realtime (Firebase의 onSnapshot에 해당)
--    profiles도 구독해서 닉네임/프사 변경이 타임라인에 바로 반영되게 한다.
-- =========================================================
do $$
declare
  t text;
begin
  foreach t in array array['posts', 'profiles'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- =========================================================
-- 5. Storage 버킷 (Firebase Storage에 해당)
--    파일 경로 규칙: {user_id}/{파일명}
--    public 버킷이라 이미지 URL은 누구나 볼 수 있고,
--    업로드/수정/삭제는 본인 폴더에만 가능합니다.
-- =========================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('posts',   'posts',   true, 5242880, array['image/*']),  -- 5MB
  ('avatars', 'avatars', true, 5242880, array['image/*'])
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 본인 폴더 조회 (덮어쓰기 업로드에 필요)
drop policy if exists "storage: 본인 폴더 조회" on storage.objects;
create policy "storage: 본인 폴더 조회"
  on storage.objects for select
  to authenticated
  using (
    bucket_id in ('posts', 'avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "storage: 본인 폴더 업로드" on storage.objects;
create policy "storage: 본인 폴더 업로드"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id in ('posts', 'avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "storage: 본인 폴더 수정" on storage.objects;
create policy "storage: 본인 폴더 수정"
  on storage.objects for update
  to authenticated
  using (
    bucket_id in ('posts', 'avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "storage: 본인 폴더 삭제" on storage.objects;
create policy "storage: 본인 폴더 삭제"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id in ('posts', 'avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
