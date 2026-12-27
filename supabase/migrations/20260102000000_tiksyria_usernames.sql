-- ============================================================================
-- TIKSYRIA — usernames for profiles
-- Adds a unique, human-friendly @username per account (separate from full_name
-- and from the auth e-mail). Safe to run more than once.
-- ============================================================================

-- 1. Column ------------------------------------------------------------------
alter table public.profiles add column if not exists username text;

comment on column public.profiles.username is
  'Unique public handle (@name). Generated on signup, editable by the owner. Never the e-mail.';

create unique index if not exists profiles_username_unique
  on public.profiles (lower(username))
  where username is not null;

-- 2. Helpers -----------------------------------------------------------------
create or replace function public.slugify_username(seed text)
returns text
language sql
immutable
as $$
  select nullif(
    regexp_replace(lower(coalesce(seed, '')), '[^a-z0-9_]+', '', 'g'),
    ''
  );
$$;

comment on function public.slugify_username(text) is
  'Normalises a name into a username-safe string (a-z, 0-9, underscore).';

create or replace function public.generate_username(seed text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  base text;
  candidate text;
  n int := 0;
begin
  base := public.slugify_username(seed);
  if base is null or length(base) < 3 then
    base := 'creator';
  end if;
  base := left(base, 20);
  candidate := base;

  while exists (select 1 from public.profiles p where lower(p.username) = candidate) loop
    n := n + 1;
    candidate := left(base, 20 - length(n::text) - 1) || '_' || n::text;
  end loop;

  return candidate;
end;
$$;

comment on function public.generate_username(text) is
  'Builds a unique username from a seed, appending _2, _3, … when taken.';

-- 3. Backfill existing accounts ----------------------------------------------
update public.profiles p
set username = public.generate_username(coalesce(nullif(p.full_name, ''), 'creator'))
where p.username is null;

-- 4. Create usernames on signup ---------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta jsonb;
  v_locale text;
  v_name text;
begin
  meta := coalesce(new.raw_user_meta_data, '{}'::jsonb);

  v_locale := case
    when meta->>'locale' in ('ar', 'en') then meta->>'locale'
    else 'ar'
  end;

  v_name := coalesce(
    nullif(meta->>'full_name', ''),
    nullif(meta->>'name', ''),
    split_part(coalesce(new.email, ''), '@', 1)
  );

  insert into public.profiles (id, full_name, avatar_url, locale, username)
  values (
    new.id,
    v_name,
    coalesce(
      nullif(meta->>'avatar_url', ''),
      nullif(meta->>'picture', '')
    ),
    v_locale,
    public.generate_username(v_name)
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

-- 5. Owner APIs --------------------------------------------------------------
create or replace function public.username_available(candidate text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.slugify_username(candidate) is not null
    and length(public.slugify_username(candidate)) >= 3
    and not exists (
      select 1 from public.profiles p
      where lower(p.username) = public.slugify_username(candidate)
        and p.id <> auth.uid()
    );
$$;

comment on function public.username_available(text) is
  'True when nobody else owns this username. Used by the account screen before saving.';

create or replace function public.set_username(candidate text)
returns text
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  cleaned text;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;

  cleaned := public.slugify_username(candidate);

  if cleaned is null or length(cleaned) < 3 then
    raise exception 'username_invalid';
  end if;

  cleaned := left(cleaned, 20);

  if exists (
    select 1 from public.profiles p
    where lower(p.username) = cleaned and p.id <> uid
  ) then
    raise exception 'username_taken';
  end if;

  update public.profiles set username = cleaned where id = uid;

  if not found then
    insert into public.profiles (id, username) values (uid, cleaned)
    on conflict (id) do update set username = excluded.username;
  end if;

  return cleaned;
end;
$$;

comment on function public.set_username(text) is
  'Owner-only username change with uniqueness check; raises username_taken / username_invalid.';

grant execute on function public.username_available(text) to authenticated;
grant execute on function public.set_username(text) to authenticated;

-- 6. Reload PostgREST schema cache ------------------------------------------
do $pgrst$
begin
  notify pgrst, 'reload schema';
exception
  when others then
    raise notice 'TIKSYRIA: could not notify PostgREST (%): %', sqlstate, sqlerrm;
end
$pgrst$;
