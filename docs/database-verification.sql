-- 1. Confirm RLS is enabled on every MenuQR table.
select
  schemaname,
  tablename,
  rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('profiles', 'restaurants', 'categories', 'menu_items')
order by tablename;

-- 2. Confirm the policies exist.
select
  schemaname,
  tablename,
  policyname,
  roles,
  cmd,
  permissive
from pg_policies
where schemaname = 'public'
  and tablename in ('profiles', 'restaurants', 'categories', 'menu_items')
order by tablename, policyname;

-- 3. Confirm the signup profile trigger exists.
select tgname, tgenabled
from pg_trigger
where tgrelid = 'auth.users'::regclass
  and tgname = 'on_auth_user_created';

-- 4. Confirm foreign keys and indexes.
select
  conrelid::regclass as table_name,
  conname,
  pg_get_constraintdef(oid) as definition
from pg_constraint
where connamespace = 'public'::regnamespace
  and contype = 'f'
order by conrelid::regclass::text, conname;

-- 5. Optional: inspect the published slug trigger function.
select pg_get_functiondef(
  'public.enforce_restaurant_publish_rules()'::regprocedure
);

-- 6. Confirm the restaurant slug availability check exists.
select
  routine_name,
  routine_type
from information_schema.routines
where routine_schema = 'public'
  and routine_name in ('is_restaurant_slug_available', 'move_category')
order by routine_name;
