-- ============================================================================
-- TIKSYRIA — better usernames for non-Latin names
-- Arabic (or other non-Latin) display names used to fall back to "creator".
-- Prefer the e-mail local part, which is always ASCII, and repair the rows
-- that already received a generic handle.
-- ============================================================================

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
  v_seed text;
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

  -- "محمد شمو" cannot become a handle, so fall back to the e-mail local part
  -- (mshmw810) instead of a generic "creator".
  v_seed := coalesce(
    nullif(public.slugify_username(v_name), ''),
    nullif(public.slugify_username(split_part(coalesce(new.email, ''), '@', 1)), ''),
    'creator'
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
    public.generate_username(v_seed)
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

-- Repair generic handles that were created before this fix.
update public.profiles p
set username = public.generate_username(
  coalesce(
    nullif(public.slugify_username(split_part(coalesce(u.email, ''), '@', 1)), ''),
    'creator'
  )
)
from auth.users u
where u.id = p.id
  and p.username is not null
  and (p.username = 'creator' or p.username ~ '^creator_[0-9]+$');

do $pgrst$
begin
  notify pgrst, 'reload schema';
exception
  when others then
    raise notice 'TIKSYRIA: could not notify PostgREST (%): %', sqlstate, sqlerrm;
end
$pgrst$;
