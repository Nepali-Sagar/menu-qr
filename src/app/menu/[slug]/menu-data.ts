import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig } from "@/lib/supabase/env";
import type {
  PublicCategory,
  PublicMenuData,
  PublicMenuItem,
  PublicRestaurant,
} from "./types";

type PublicRestaurantMetadata = Pick<
  PublicRestaurant,
  "name" | "description" | "cover_url"
>;

type PublicCategoryWithItems = PublicCategory & {
  menu_items: PublicMenuItem[] | null;
};

type PublicRestaurantWithMenu = PublicRestaurant & {
  categories: PublicCategoryWithItems[] | null;
};

function createAnonymousSupabaseClient() {
  const { url, anonKey } = getSupabasePublicConfig();
  return createClient(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export async function getPublishedRestaurant(
  slug: string,
): Promise<PublicRestaurantMetadata | null> {
  "use cache";

  const supabase = createAnonymousSupabaseClient();
  const { data, error } = await supabase
    .from("restaurants")
    .select("name, description, cover_url")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load the public restaurant: ${error.message}`);
  }

  return data as PublicRestaurantMetadata | null;
}

export async function getPublishedMenu(
  slug: string,
): Promise<PublicMenuData | null> {
  const supabase = createAnonymousSupabaseClient();
  const { data, error } = await supabase
    .from("restaurants")
    .select(
      "id, slug, name, name_ne, description, description_ne, logo_url, cover_url, address, phone, opening_hours, theme, categories(id, name, name_ne, sort_order, menu_items(id, category_id, name, name_ne, description, description_ne, price, image_url, is_available, sort_order))",
    )
    .eq("slug", slug)
    .eq("is_published", true)
    .eq("categories.is_active", true)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load the public menu: ${error.message}`);
  }
  if (!data) {
    return null;
  }

  const { categories: nestedCategories, ...restaurant } =
    data as PublicRestaurantWithMenu;
  const categories = (nestedCategories ?? [])
    .map(({ id, name, name_ne, sort_order }) => ({
      id,
      name,
      name_ne,
      sort_order,
    }))
    .sort(compareSortOrder);
  const items = (nestedCategories ?? [])
    .flatMap((category) => category.menu_items ?? [])
    .sort(compareSortOrder);

  return {
    restaurant,
    categories,
    items,
  };
}

function compareSortOrder(
  first: { id: string; sort_order: number },
  second: { id: string; sort_order: number },
) {
  return first.sort_order - second.sort_order || first.id.localeCompare(second.id);
}
