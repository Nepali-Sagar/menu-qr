create or replace function public.move_category(
  target_category_id uuid,
  move_direction text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_restaurant_id uuid;
  current_sort_order integer;
  neighbor_category_id uuid;
begin
  if auth.uid() is null or move_direction not in ('up', 'down') then
    return false;
  end if;

  select c.restaurant_id, c.sort_order
    into current_restaurant_id, current_sort_order
  from public.categories as c
  join public.restaurants as r on r.id = c.restaurant_id
  where c.id = target_category_id
    and r.owner_id = auth.uid();

  if not found then
    return false;
  end if;

  if move_direction = 'up' then
    select c.id
      into neighbor_category_id
    from public.categories as c
    where c.restaurant_id = current_restaurant_id
      and (c.sort_order, c.id) < (current_sort_order, target_category_id)
    order by c.sort_order desc, c.id desc
    limit 1;
  else
    select c.id
      into neighbor_category_id
    from public.categories as c
    where c.restaurant_id = current_restaurant_id
      and (c.sort_order, c.id) > (current_sort_order, target_category_id)
    order by c.sort_order asc, c.id asc
    limit 1;
  end if;

  if neighbor_category_id is null then
    return false;
  end if;

  with ranked_categories as materialized (
    select
      c.id,
      (row_number() over (order by c.sort_order, c.id) - 1)::integer as position
    from public.categories as c
    where c.restaurant_id = current_restaurant_id
  )
  update public.categories as c
  set sort_order = case
    when c.id = target_category_id then (
      select position
      from ranked_categories
      where id = neighbor_category_id
    )
    when c.id = neighbor_category_id then (
      select position
      from ranked_categories
      where id = target_category_id
    )
    else ranked_categories.position
  end
  from ranked_categories
  where c.id = ranked_categories.id;

  return true;
end;
$$;

revoke all on function public.move_category(uuid, text) from public;
grant execute on function public.move_category(uuid, text) to authenticated;
