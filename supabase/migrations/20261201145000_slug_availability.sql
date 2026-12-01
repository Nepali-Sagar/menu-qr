create or replace function public.is_restaurant_slug_available(candidate_slug text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when candidate_slug is null
      or candidate_slug !~ '^[a-z0-9-]{3,40}$'
    then false
    else not exists (
      select 1
      from public.restaurants as r
      where r.slug = candidate_slug
        and (auth.uid() is null or r.owner_id <> auth.uid())
    )
  end;
$$;

revoke all on function public.is_restaurant_slug_available(text) from public;
grant execute on function public.is_restaurant_slug_available(text) to anon, authenticated;
