-- ============================================================================
-- TIKSYRIA — Supabase Auth schema
-- Target: PostgreSQL 15+ (Supabase)
-- ----------------------------------------------------------------------------
-- Creates:
--   * public.profiles       — one profile row per auth user
--   * public.user_settings  — one JSONB settings document per auth user
--   * RLS policies so users can only read/write their own rows
--   * handle_new_user()     — auto-creates a profile after signup
--   * set_updated_at()      — keeps updated_at columns accurate
--   * avatars storage bucket + owner-scoped storage policies
--
-- How to run:
--   1. Supabase Dashboard → SQL Editor → New query → paste this file → Run.
--   2. Or, with the Supabase CLI linked to the project:
--        supabase db push
--
-- This migration is idempotent: it is safe to run more than once. It uses
-- "if not exists", "create or replace", and drops policies/triggers before
-- recreating them. The storage section is isolated in an exception block so
-- a project without the storage schema still gets the rest of the migration.
-- ============================================================================


-- ----------------------------------------------------------------------------
-- 1. Profiles
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  avatar_url text,
  locale text not null default 'ar' check (locale in ('ar', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is
  'TIKSYRIA user profiles. One row per auth.users row; created automatically by the handle_new_user trigger.';
comment on column public.profiles.id is
  'Matches auth.users.id. Deleting the auth user deletes this profile (ON DELETE CASCADE).';
comment on column public.profiles.full_name is
  'Display name collected at signup from full_name, then name, then the email local-part.';
comment on column public.profiles.avatar_url is
  'Optional profile image URL. Avatars uploaded to Supabase Storage live in the public avatars bucket.';
comment on column public.profiles.locale is
  'Dashboard language: ar (Arabic, default) or en (English).';
comment on column public.profiles.created_at is
  'Row creation timestamp (UTC).';
comment on column public.profiles.updated_at is
  'Last update timestamp (UTC), maintained by the set_updated_at trigger.';


-- ----------------------------------------------------------------------------
-- 2. Per-user dashboard settings
-- ----------------------------------------------------------------------------
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

comment on table public.user_settings is
  'One row per TIKSYRIA user holding the PersistedSettings JSON document (lang, lastUsername, alerts, goals, challenges, social, links, linkProfile, integrations, favorites).';
comment on column public.user_settings.user_id is
  'Owner of these settings. Matches auth.users.id; cascades on user deletion.';
comment on column public.user_settings.data is
  'PersistedSettings as JSONB. Treat it as an opaque document owned by the frontend, but keep it valid JSON.';
comment on column public.user_settings.updated_at is
  'Last settings save timestamp (UTC), maintained by the set_updated_at trigger.';


-- ----------------------------------------------------------------------------
-- 3. Row Level Security
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_settings enable row level security;

-- Explicit grants: RLS still decides which rows are visible. Without these,
-- projects that do not rely on Supabase's default grants can get "permission
-- denied for table ..." even for an authenticated user.
grant select, insert, update, delete on table public.profiles to authenticated;
grant select, insert, update, delete on table public.user_settings to authenticated;

-- profiles: the owner is the only user who can select/insert/update/delete.
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists profiles_delete_own on public.profiles;
create policy profiles_delete_own
  on public.profiles
  for delete
  to authenticated
  using (auth.uid() = id);

-- user_settings: the owner is the only user who can select/insert/update/delete.
drop policy if exists user_settings_select_own on public.user_settings;
create policy user_settings_select_own
  on public.user_settings
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists user_settings_insert_own on public.user_settings;
create policy user_settings_insert_own
  on public.user_settings
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists user_settings_update_own on public.user_settings;
create policy user_settings_update_own
  on public.user_settings
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists user_settings_delete_own on public.user_settings;
create policy user_settings_delete_own
  on public.user_settings
  for delete
  to authenticated
  using (auth.uid() = user_id);


-- ----------------------------------------------------------------------------
-- 4. Auto-create a profile after signup
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta jsonb;
  v_locale text;
begin
  meta := coalesce(new.raw_user_meta_data, '{}'::jsonb);

  v_locale := case
    when meta->>'locale' in ('ar', 'en') then meta->>'locale'
    else 'ar'
  end;

  insert into public.profiles (id, full_name, avatar_url, locale)
  values (
    new.id,
    coalesce(
      nullif(meta->>'full_name', ''),
      nullif(meta->>'name', ''),
      split_part(coalesce(new.email, ''), '@', 1)
    ),
    coalesce(
      nullif(meta->>'avatar_url', ''),
      nullif(meta->>'picture', '')
    ),
    v_locale
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

comment on function public.handle_new_user() is
  'AFTER INSERT trigger on auth.users: creates the matching public.profiles row from signup metadata.';

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();


-- ----------------------------------------------------------------------------
-- 5. updated_at maintenance
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

comment on function public.set_updated_at() is
  'BEFORE UPDATE trigger: sets NEW.updated_at to now(). Used by profiles and user_settings.';

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

drop trigger if exists user_settings_set_updated_at on public.user_settings;
create trigger user_settings_set_updated_at
  before update on public.user_settings
  for each row
  execute function public.set_updated_at();


-- ----------------------------------------------------------------------------
-- 6. Avatar storage
-- ----------------------------------------------------------------------------
-- Bucket layout: avatars/<auth.uid()>/<file>. The first folder segment must be
-- the user's UUID. Public read is intentional (avatars are shown in the UI);
-- writes are restricted to the owner. Wrapped in an exception block because
-- some deployments may not expose the storage schema to this migration role.
do $storage_setup$
begin
  insert into storage.buckets (id, name, public)
  values ('avatars', 'avatars', true)
  on conflict (id) do nothing;

  drop policy if exists avatars_public_read on storage.objects;
  create policy avatars_public_read
    on storage.objects
    for select
    using (bucket_id = 'avatars');

  drop policy if exists avatars_authenticated_insert on storage.objects;
  create policy avatars_authenticated_insert
    on storage.objects
    for insert
    to authenticated
    with check (
      bucket_id = 'avatars'
      and (storage.foldername(name))[1] = auth.uid()::text
    );

  drop policy if exists avatars_authenticated_update on storage.objects;
  create policy avatars_authenticated_update
    on storage.objects
    for update
    to authenticated
    using (
      bucket_id = 'avatars'
      and (storage.foldername(name))[1] = auth.uid()::text
    )
    with check (
      bucket_id = 'avatars'
      and (storage.foldername(name))[1] = auth.uid()::text
    );

  drop policy if exists avatars_authenticated_delete on storage.objects;
  create policy avatars_authenticated_delete
    on storage.objects
    for delete
    to authenticated
    using (
      bucket_id = 'avatars'
      and (storage.foldername(name))[1] = auth.uid()::text
    );
exception
  when others then
    raise notice 'TIKSYRIA: storage setup skipped (%): %', sqlstate, sqlerrm;
end
$storage_setup$;


-- ----------------------------------------------------------------------------
-- 7. Ask PostgREST to pick up the new tables/functions immediately
-- ----------------------------------------------------------------------------
do $pgrst_reload$
begin
  notify pgrst, 'reload schema';
exception
  when others then
    raise notice 'TIKSYRIA: could not notify PostgREST (%): %', sqlstate, sqlerrm;
end
$pgrst_reload$;
