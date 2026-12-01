"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  createSupabaseServerClient,
  getSupabaseUser,
} from "@/lib/supabase/server";

export type MenuActionState = {
  kind: "idle" | "success" | "notice" | "error";
  message: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

const categorySchema = z.object({
  name: z.string().trim().min(1, "Enter a category name.").max(100),
  name_ne: z
    .string()
    .trim()
    .max(100, "Use 100 characters or fewer.")
    .transform((value) => value || null),
});

const priceSchema = z
  .string()
  .trim()
  .min(1, "Enter a price.")
  .regex(/^\d+(?:\.\d{1,2})?$/, "Enter a non-negative number with up to 2 decimals.")
  .transform(Number)
  .pipe(z.number().max(99_999_999.99, "Price is too large."));

const itemFields = {
  name: z.string().trim().min(1, "Enter an item name.").max(120),
  name_ne: z
    .string()
    .trim()
    .max(120, "Use 120 characters or fewer.")
    .transform((value) => value || null),
  description: z
    .string()
    .trim()
    .max(500, "Use 500 characters or fewer.")
    .transform((value) => value || null),
  description_ne: z
    .string()
    .trim()
    .max(500, "Use 500 characters or fewer.")
    .transform((value) => value || null),
  price: priceSchema,
  category_id: z.string().uuid("Choose a category."),
  is_available: z.boolean(),
};

const itemSchema = z.object(itemFields);
const itemUpdateSchema = itemSchema.extend({
  item_id: z.string().uuid("Invalid menu item."),
});

const uuidSchema = z.string().uuid();
const categoryIdSchema = z.object({ category_id: uuidSchema });
const itemIdSchema = z.object({ item_id: uuidSchema });

type OwnerContext =
  | {
      ok: true;
      supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>;
      restaurantId: string;
      restaurantSlug: string | null;
      userId: string;
    }
  | { ok: false; state: MenuActionState };

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function actionFailure(message: string): MenuActionState {
  return { kind: "error", message };
}

function validationFailure(error: z.ZodError): MenuActionState {
  return {
    kind: "error",
    message: "Please review the highlighted fields.",
    fieldErrors: error.flatten().fieldErrors,
  };
}

async function getOwnerContext(): Promise<OwnerContext> {
  const supabase = await createSupabaseServerClient();
  const user = await getSupabaseUser(supabase);

  if (!user) {
    return {
      ok: false,
      state: actionFailure("Your session expired. Please log in again."),
    };
  }

  const { data: restaurant, error } = await supabase
    .from("restaurants")
    .select("id, slug")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load your restaurant: ${error.message}`);
  }
  if (!restaurant) {
    return {
      ok: false,
      state: actionFailure("Add your restaurant details before building its menu."),
    };
  }

  return {
    ok: true,
    supabase,
    restaurantId: restaurant.id,
    restaurantSlug: restaurant.slug,
    userId: user.id,
  };
}

async function ensureCategoryBelongsToRestaurant(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  restaurantId: string,
  categoryId: string,
) {
  const { data, error } = await supabase
    .from("categories")
    .select("id")
    .eq("id", categoryId)
    .eq("restaurant_id", restaurantId)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not verify the category: ${error.message}`);
  }

  return Boolean(data);
}

async function nextCategorySortOrder(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  restaurantId: string,
) {
  const { data, error } = await supabase
    .from("categories")
    .select("sort_order")
    .eq("restaurant_id", restaurantId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not prepare the category order: ${error.message}`);
  }

  return (data?.sort_order ?? -1) + 1;
}

async function nextItemSortOrder(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  categoryId: string,
) {
  const { data, error } = await supabase
    .from("menu_items")
    .select("sort_order")
    .eq("category_id", categoryId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not prepare the menu item order: ${error.message}`);
  }

  return (data?.sort_order ?? -1) + 1;
}

function refreshMenu(restaurantSlug: string | null) {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/menu");
  if (restaurantSlug) {
    revalidatePath(`/menu/${restaurantSlug}`);
  }
}

export async function createCategory(
  _previousState: MenuActionState,
  formData: FormData,
): Promise<MenuActionState> {
  const parsed = categorySchema.safeParse({
    name: getString(formData, "name"),
    name_ne: getString(formData, "name_ne"),
  });
  if (!parsed.success) {
    return validationFailure(parsed.error);
  }

  const owner = await getOwnerContext();
  if (!owner.ok) {
    return owner.state;
  }

  const sort_order = await nextCategorySortOrder(
    owner.supabase,
    owner.restaurantId,
  );
  const { error } = await owner.supabase.from("categories").insert({
    ...parsed.data,
    restaurant_id: owner.restaurantId,
    sort_order,
  });

  if (error) {
    throw new Error(`Could not create the category: ${error.message}`);
  }

  refreshMenu(owner.restaurantSlug);
  return { kind: "success", message: "Category added." };
}

export async function updateCategory(
  _previousState: MenuActionState,
  formData: FormData,
): Promise<MenuActionState> {
  const parsed = categorySchema
    .extend({ category_id: uuidSchema })
    .safeParse({
      name: getString(formData, "name"),
      name_ne: getString(formData, "name_ne"),
      category_id: getString(formData, "category_id"),
    });
  if (!parsed.success) {
    return validationFailure(parsed.error);
  }

  const owner = await getOwnerContext();
  if (!owner.ok) {
    return owner.state;
  }

  const { category_id, ...updates } = parsed.data;
  const { data, error } = await owner.supabase
    .from("categories")
    .update(updates)
    .eq("id", category_id)
    .eq("restaurant_id", owner.restaurantId)
    .select("id")
    .maybeSingle();

  if (error) {
    throw new Error(`Could not update the category: ${error.message}`);
  }
  if (!data) {
    return actionFailure("That category was not found in your restaurant.");
  }

  refreshMenu(owner.restaurantSlug);
  return { kind: "success", message: "Category updated." };
}

export async function deleteCategory(
  _previousState: MenuActionState,
  formData: FormData,
): Promise<MenuActionState> {
  const parsed = categoryIdSchema.safeParse({
    category_id: getString(formData, "category_id"),
  });
  if (!parsed.success) {
    return actionFailure("Invalid category.");
  }

  const owner = await getOwnerContext();
  if (!owner.ok) {
    return owner.state;
  }

  const { category_id } = parsed.data;
  const belongsToOwner = await ensureCategoryBelongsToRestaurant(
    owner.supabase,
    owner.restaurantId,
    category_id,
  );
  if (!belongsToOwner) {
    return actionFailure("That category was not found in your restaurant.");
  }

  const { count, error: countError } = await owner.supabase
    .from("menu_items")
    .select("id", { count: "exact", head: true })
    .eq("restaurant_id", owner.restaurantId)
    .eq("category_id", category_id);

  if (countError) {
    throw new Error(`Could not count the category's menu items: ${countError.message}`);
  }
  if (count) {
    return actionFailure(
      `This category still has ${count} ${count === 1 ? "item" : "items"}. Move or delete them before deleting the category.`,
    );
  }

  const { data, error } = await owner.supabase
    .from("categories")
    .delete()
    .eq("id", category_id)
    .eq("restaurant_id", owner.restaurantId)
    .select("id")
    .maybeSingle();

  if (error?.code === "23503") {
    return actionFailure("This category now has menu items. Move or delete them first.");
  }
  if (error) {
    throw new Error(`Could not delete the category: ${error.message}`);
  }
  if (!data) {
    return actionFailure("That category was not found in your restaurant.");
  }

  refreshMenu(owner.restaurantSlug);
  return { kind: "success", message: "Category deleted." };
}

export async function setCategoryActive(
  _previousState: MenuActionState,
  formData: FormData,
): Promise<MenuActionState> {
  const parsed = z
    .object({
      category_id: uuidSchema,
      is_active: z.enum(["true", "false"]).transform((value) => value === "true"),
    })
    .safeParse({
      category_id: getString(formData, "category_id"),
      is_active: getString(formData, "is_active"),
    });
  if (!parsed.success) {
    return actionFailure("Invalid category status.");
  }

  const owner = await getOwnerContext();
  if (!owner.ok) {
    return owner.state;
  }

  const { data, error } = await owner.supabase
    .from("categories")
    .update({ is_active: parsed.data.is_active })
    .eq("id", parsed.data.category_id)
    .eq("restaurant_id", owner.restaurantId)
    .select("id")
    .maybeSingle();

  if (error) {
    throw new Error(`Could not update category status: ${error.message}`);
  }
  if (!data) {
    return actionFailure("That category was not found in your restaurant.");
  }

  refreshMenu(owner.restaurantSlug);
  return {
    kind: "success",
    message: parsed.data.is_active ? "Category activated." : "Category deactivated.",
  };
}

export async function moveCategory(
  _previousState: MenuActionState,
  formData: FormData,
): Promise<MenuActionState> {
  const parsed = z
    .object({
      category_id: uuidSchema,
      direction: z.enum(["up", "down"]),
    })
    .safeParse({
      category_id: getString(formData, "category_id"),
      direction: getString(formData, "direction"),
    });
  if (!parsed.success) {
    return actionFailure("Invalid category order request.");
  }

  const owner = await getOwnerContext();
  if (!owner.ok) {
    return owner.state;
  }

  const belongsToOwner = await ensureCategoryBelongsToRestaurant(
    owner.supabase,
    owner.restaurantId,
    parsed.data.category_id,
  );
  if (!belongsToOwner) {
    return actionFailure("That category was not found in your restaurant.");
  }

  const { data: moved, error } = await owner.supabase.rpc("move_category", {
    target_category_id: parsed.data.category_id,
    move_direction: parsed.data.direction,
  });

  if (error) {
    throw new Error(`Could not reorder categories: ${error.message}`);
  }
  if (!moved) {
    return {
      kind: "notice",
      message: `This category is already at the ${
        parsed.data.direction === "up" ? "top" : "bottom"
      }.`,
    };
  }

  refreshMenu(owner.restaurantSlug);
  return { kind: "success", message: "Category order updated." };
}

export async function createMenuItem(
  _previousState: MenuActionState,
  formData: FormData,
): Promise<MenuActionState> {
  const parsed = itemSchema.safeParse({
    name: getString(formData, "name"),
    name_ne: getString(formData, "name_ne"),
    description: getString(formData, "description"),
    description_ne: getString(formData, "description_ne"),
    price: getString(formData, "price"),
    category_id: getString(formData, "category_id"),
    is_available: formData.get("is_available") === "on",
  });
  if (!parsed.success) {
    return validationFailure(parsed.error);
  }

  const owner = await getOwnerContext();
  if (!owner.ok) {
    return owner.state;
  }

  const belongsToOwner = await ensureCategoryBelongsToRestaurant(
    owner.supabase,
    owner.restaurantId,
    parsed.data.category_id,
  );
  if (!belongsToOwner) {
    return actionFailure("Choose a category from your restaurant.");
  }

  const sort_order = await nextItemSortOrder(owner.supabase, parsed.data.category_id);
  const { error } = await owner.supabase.from("menu_items").insert({
    ...parsed.data,
    restaurant_id: owner.restaurantId,
    sort_order,
  });

  if (error) {
    throw new Error(`Could not create the menu item: ${error.message}`);
  }

  refreshMenu(owner.restaurantSlug);
  return { kind: "success", message: "Menu item added." };
}

export async function updateMenuItem(
  _previousState: MenuActionState,
  formData: FormData,
): Promise<MenuActionState> {
  const parsed = itemUpdateSchema.safeParse({
    item_id: getString(formData, "item_id"),
    name: getString(formData, "name"),
    name_ne: getString(formData, "name_ne"),
    description: getString(formData, "description"),
    description_ne: getString(formData, "description_ne"),
    price: getString(formData, "price"),
    category_id: getString(formData, "category_id"),
    is_available: formData.get("is_available") === "on",
  });
  if (!parsed.success) {
    return validationFailure(parsed.error);
  }

  const owner = await getOwnerContext();
  if (!owner.ok) {
    return owner.state;
  }

  const belongsToOwner = await ensureCategoryBelongsToRestaurant(
    owner.supabase,
    owner.restaurantId,
    parsed.data.category_id,
  );
  if (!belongsToOwner) {
    return actionFailure("Choose a category from your restaurant.");
  }

  const { item_id, ...updates } = parsed.data;
  const { data, error } = await owner.supabase
    .from("menu_items")
    .update(updates)
    .eq("id", item_id)
    .eq("restaurant_id", owner.restaurantId)
    .select("id")
    .maybeSingle();

  if (error) {
    throw new Error(`Could not update the menu item: ${error.message}`);
  }
  if (!data) {
    return actionFailure("That menu item was not found in your restaurant.");
  }

  refreshMenu(owner.restaurantSlug);
  return { kind: "success", message: "Menu item updated." };
}

export async function setMenuItemAvailability(
  itemId: string,
  isAvailable: boolean,
): Promise<MenuActionState> {
  const parsed = z
    .object({
      item_id: uuidSchema,
      is_available: z.boolean(),
    })
    .safeParse({ item_id: itemId, is_available: isAvailable });
  if (!parsed.success) {
    return actionFailure("Invalid menu item availability.");
  }

  const owner = await getOwnerContext();
  if (!owner.ok) {
    return owner.state;
  }

  const { data, error } = await owner.supabase
    .from("menu_items")
    .update({ is_available: parsed.data.is_available })
    .eq("id", parsed.data.item_id)
    .eq("restaurant_id", owner.restaurantId)
    .select("id")
    .maybeSingle();

  if (error) {
    throw new Error(`Could not update item availability: ${error.message}`);
  }
  if (!data) {
    return actionFailure("That menu item was not found in your restaurant.");
  }

  refreshMenu(owner.restaurantSlug);
  return { kind: "success", message: "Availability updated." };
}

export async function updateMenuItemPrice(
  itemId: string,
  price: string,
): Promise<MenuActionState> {
  const parsedItemId = uuidSchema.safeParse(itemId);
  const parsedPrice = priceSchema.safeParse(price);
  if (!parsedItemId.success || !parsedPrice.success) {
    return actionFailure(
      parsedPrice.success
        ? "Invalid menu item."
        : parsedPrice.error.issues[0]?.message ?? "Enter a valid price.",
    );
  }

  const owner = await getOwnerContext();
  if (!owner.ok) {
    return owner.state;
  }

  const { data, error } = await owner.supabase
    .from("menu_items")
    .update({ price: parsedPrice.data })
    .eq("id", parsedItemId.data)
    .eq("restaurant_id", owner.restaurantId)
    .select("id")
    .maybeSingle();

  if (error) {
    throw new Error(`Could not update the menu item price: ${error.message}`);
  }
  if (!data) {
    return actionFailure("That menu item was not found in your restaurant.");
  }

  refreshMenu(owner.restaurantSlug);
  return { kind: "success", message: "Price updated." };
}

export async function deleteMenuItem(
  _previousState: MenuActionState,
  formData: FormData,
): Promise<MenuActionState> {
  const parsed = itemIdSchema.safeParse({
    item_id: getString(formData, "item_id"),
  });
  if (!parsed.success) {
    return actionFailure("Invalid menu item.");
  }

  const owner = await getOwnerContext();
  if (!owner.ok) {
    return owner.state;
  }

  const { data: item, error: itemError } = await owner.supabase
    .from("menu_items")
    .select("id, image_url")
    .eq("id", parsed.data.item_id)
    .eq("restaurant_id", owner.restaurantId)
    .maybeSingle();

  if (itemError) {
    throw new Error(`Could not load the menu item before deleting it: ${itemError.message}`);
  }
  if (!item) {
    return actionFailure("That menu item was not found in your restaurant.");
  }

  if (item.image_url) {
    const imagePath = `${owner.restaurantId}/items/${item.id}.webp`;
    const { error: imageError } = await owner.supabase.storage
      .from("restaurant-images")
      .remove([imagePath]);

    if (imageError) {
      throw new Error(`Could not delete the menu item photo: ${imageError.message}`);
    }
  }

  const { data, error } = await owner.supabase
    .from("menu_items")
    .delete()
    .eq("id", parsed.data.item_id)
    .eq("restaurant_id", owner.restaurantId)
    .select("id")
    .maybeSingle();

  if (error) {
    throw new Error(`Could not delete the menu item: ${error.message}`);
  }
  if (!data) {
    return actionFailure("That menu item was not found in your restaurant.");
  }

  refreshMenu(owner.restaurantSlug);
  return { kind: "success", message: "Menu item deleted." };
}
