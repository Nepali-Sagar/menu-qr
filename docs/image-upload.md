# Restaurant image uploads

The dashboard checks the selected file is an image and no larger than 5 MB. It uses the browser Canvas API to decode the image, scale it down without changing its aspect ratio, and encode it as WebP at about 80% quality:

- Logo: maximum width 400 px
- Cover: maximum width 1280 px
- Item photo: maximum width 800 px

This keeps photo processing on the owner's device and avoids adding an image-compression dependency. The dashboard shows separate preparing and uploading states; it does not report a byte-by-byte upload percentage.

Uploads use the public `restaurant-images` Supabase Storage bucket. The public bucket allows menu visitors to fetch images by URL; authenticated owners can manage objects only in their restaurant-ID folder. Replacing a logo, cover, or item photo overwrites its stable `.webp` path, so it leaves no second copy. Deleting a menu item removes its item-photo object.

Apply `supabase/migrations/20261201153000_restaurant_images.sql` after the earlier database migrations, then apply `supabase/migrations/20261201160000_qualify_restaurant_image_storage_path.sql`. The follow-up migration is required for projects that already applied the original image migration. Then run `docs/database-verification.sql` to inspect the bucket and Storage policies.

Supabase currently lists **1 GB of file storage** on its Free plan. Check the [Supabase pricing page](https://supabase.com/pricing) for current limits before launch.
