-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  created_at timestamptz not null default now()
);

-- 2. Restaurants
create table if not exists public.restaurants (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text,
  name_ne text,
  slug text
    constraint restaurants_slug_format
    check (slug is null or (slug ~ '^[a-z0-9-]{3,40}$')),
  description text,
  description_ne text,
  logo_url text,
  cover_url text,
  address text,
  phone text,
  opening_hours text,
  theme text not null default 'warm-cafe'
    constraint restaurants_theme_check
    check (theme in ('warm-cafe', 'bold-street')),
  currency text not null default 'NPR',
  is_published boolean not null default false,
  first_published_at timestamptz,
  created_at timestamptz not null default now(),
  constraint restaurants_owner_unique unique (owner_id),
  constraint restaurants_slug_unique unique (slug)
);

-- 3. Categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  name text not null,
  name_ne text,
  sort_order integer not null default 0,
  is_active boolean not null default true
);

-- 4. Menu items
create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete restrict,
  name text not null,
  name_ne text,
  description text,
  description_ne text,
  price numeric(10,2) not null constraint menu_items_price_check check (price >= 0),
  image_url text,
  is_available boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 5. Indexes
create index if not exists restaurants_slug_idx on public.restaurants(slug);
create index if not exists categories_restaurant_id_idx on public.categories(restaurant_id);
create index if not exists categories_restaurant_sort_idx
  on public.categories(restaurant_id, sort_order);
create index if not exists menu_items_restaurant_id_idx on public.menu_items(restaurant_id);
create index if not exists menu_items_category_id_idx on public.menu_items(category_id);
create index if not exists menu_items_category_sort_idx
  on public.menu_items(category_id, sort_order);

-- 6. Create a profile whenever a Supabase Auth user is created.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 7. Lock published slugs and record the first publication time.
create or replace function public.enforce_restaurant_publish_rules()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if new.is_published then
      new.first_published_at := now();
    else
      new.first_published_at := null;
    end if;
  elsif tg_op = 'UPDATE' then
    if old.first_published_at is not null
      and new.slug is distinct from old.slug
    then
      raise exception 'slug cannot be changed after the restaurant has been published';
    end if;

    if old.first_published_at is not null then
      new.first_published_at := old.first_published_at;
    elsif new.is_published then
      new.first_published_at := now();
    else
      new.first_published_at := null;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists enforce_restaurant_publish_rules on public.restaurants;
create trigger enforce_restaurant_publish_rules
  before insert or update on public.restaurants
  for each row execute function public.enforce_restaurant_publish_rules();

-- 8. Enable RLS on every table.
alter table public.profiles enable row level security;
alter table public.restaurants enable row level security;
alter table public.categories enable row level security;
alter table public.menu_items enable row level security;

-- Profiles: owners may read/update their own profile; no public read.
create policy "profiles_select_own"
  on public.profiles for select
  using (id = (select auth.uid()));

create policy "profiles_update_own"
  on public.profiles for update
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Restaurants: owners may manage only their restaurant.
create policy "restaurants_select_own"
  on public.restaurants for select
  using (owner_id = (select auth.uid()));

create policy "restaurants_insert_own"
  on public.restaurants for insert
  with check (owner_id = (select auth.uid()));

create policy "restaurants_update_own"
  on public.restaurants for update
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "restaurants_delete_own"
  on public.restaurants for delete
  using (owner_id = (select auth.uid()));

-- Categories: owners may manage only categories for their own restaurant.
create policy "categories_select_own"
  on public.categories for select
  using (
    exists (
      select 1
      from public.restaurants r
      where r.id = categories.restaurant_id
        and r.owner_id = (select auth.uid())
    )
  );

create policy "categories_insert_own"
  on public.categories for insert
  with check (
    exists (
      select 1
      from public.restaurants r
      where r.id = categories.restaurant_id
        and r.owner_id = (select auth.uid())
    )
  );

create policy "categories_update_own"
  on public.categories for update
  using (
    exists (
      select 1
      from public.restaurants r
      where r.id = categories.restaurant_id
        and r.owner_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.restaurants r
      where r.id = categories.restaurant_id
        and r.owner_id = (select auth.uid())
    )
  );

create policy "categories_delete_own"
  on public.categories for delete
  using (
    exists (
      select 1
      from public.restaurants r
      where r.id = categories.restaurant_id
        and r.owner_id = (select auth.uid())
    )
  );

-- Menu items: owners may manage only items in their own restaurant and category.
create policy "menu_items_select_own"
  on public.menu_items for select
  using (
    exists (
      select 1
      from public.restaurants r
      where r.id = menu_items.restaurant_id
        and r.owner_id = (select auth.uid())
    )
  );

create policy "menu_items_insert_own"
  on public.menu_items for insert
  with check (
    exists (
      select 1
      from public.restaurants r
      join public.categories c on c.restaurant_id = r.id
      where r.id = menu_items.restaurant_id
        and c.id = menu_items.category_id
        and r.owner_id = (select auth.uid())
    )
  );

create policy "menu_items_update_own"
  on public.menu_items for update
  using (
    exists (
      select 1
      from public.restaurants r
      where r.id = menu_items.restaurant_id
        and r.owner_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.restaurants r
      join public.categories c on c.restaurant_id = r.id
      where r.id = menu_items.restaurant_id
        and c.id = menu_items.category_id
        and r.owner_id = (select auth.uid())
    )
  );

create policy "menu_items_delete_own"
  on public.menu_items for delete
  using (
    exists (
      select 1
      from public.restaurants r
      where r.id = menu_items.restaurant_id
        and r.owner_id = (select auth.uid())
    )
  );

-- Public read: published restaurants, active categories, and their items only.
create policy "restaurants_select_public_published"
  on public.restaurants for select
  using (is_published = true);

create policy "categories_select_public_active"
  on public.categories for select
  using (
    is_active = true
    and exists (
      select 1
      from public.restaurants r
      where r.id = categories.restaurant_id
        and r.is_published = true
    )
  );

create policy "menu_items_select_public_published"
  on public.menu_items for select
  using (
    exists (
      select 1
      from public.restaurants r
      join public.categories c on c.restaurant_id = r.id
      where r.id = menu_items.restaurant_id
        and r.is_published = true
        and c.id = menu_items.category_id
        and c.is_active = true
    )
  );
