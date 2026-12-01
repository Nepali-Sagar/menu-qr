insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'restaurant-images',
  'restaurant-images',
  true,
  5242880,
  array['image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "restaurant_images_owner_select" on storage.objects;
create policy "restaurant_images_owner_select"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'restaurant-images'
  and exists (
    select 1
    from public.restaurants as r
    where r.id::text = (storage.foldername(storage.objects.name))[1]
      and r.owner_id = (select auth.uid())
  )
);

drop policy if exists "restaurant_images_owner_insert" on storage.objects;
create policy "restaurant_images_owner_insert"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'restaurant-images'
  and exists (
    select 1
    from public.restaurants as r
    where r.id::text = (storage.foldername(storage.objects.name))[1]
      and r.owner_id = (select auth.uid())
  )
);

drop policy if exists "restaurant_images_owner_update" on storage.objects;
create policy "restaurant_images_owner_update"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'restaurant-images'
  and exists (
    select 1
    from public.restaurants as r
    where r.id::text = (storage.foldername(storage.objects.name))[1]
      and r.owner_id = (select auth.uid())
  )
)
with check (
  bucket_id = 'restaurant-images'
  and exists (
    select 1
    from public.restaurants as r
    where r.id::text = (storage.foldername(storage.objects.name))[1]
      and r.owner_id = (select auth.uid())
  )
);

drop policy if exists "restaurant_images_owner_delete" on storage.objects;
create policy "restaurant_images_owner_delete"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'restaurant-images'
  and exists (
    select 1
    from public.restaurants as r
    where r.id::text = (storage.foldername(storage.objects.name))[1]
      and r.owner_id = (select auth.uid())
  )
);
