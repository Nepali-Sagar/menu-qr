# Public menu

The customer menu is served at `/menu/{slug}` using an anonymous Supabase client. The query selects only public restaurant fields; Supabase RLS limits results to published restaurants, active categories, and their items. Sold-out items remain visible.

Freshness uses on-demand invalidation, not timed revalidation. The page reads menu data at request time, and restaurant, menu, and image actions call `revalidatePath` for the restaurant's `/menu/{slug}` route. This avoids serving stale menu data after an owner edit; the tradeoff is that each menu request reads current data from Supabase instead of relying on a timed page cache.
