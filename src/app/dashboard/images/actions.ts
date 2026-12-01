"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  createSupabaseServerClient,
  getSupabaseUser,
} from "@/lib/supabase/server";

const imageReferenceSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.enum(["logo", "cover"]) }),
  z.object({ kind: z.literal("item"), itemId: z.string().uuid() }),
]);

export type SaveImageReferenceResult =
  | { success: true; publicUrl: string }
  | { success: false; message: string };

export async function saveImageReference(
  kind: string,
  itemId?: string,
): Promise<SaveImageReferenceResult> {
  const parsed = imageReferenceSchema.safeParse({ kind, itemId });
  if (!parsed.success) {
    return { success: false, message: "Invalid image destination." };
  }
  const supabase = await createSupabaseServerClient();
  const user = await getSupabaseUser(supabase);
  if (!user) {
    return { success: false, message: "Your session expired. Please log in again." };
  }

  const { data: restaurant, error: restaurantError } = await supabase
    .from("restaurants")
    .select("id, slug")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (restaurantError) {
    throw new Error(`Could not load your restaurant: ${restaurantError.message}`);
  }
  if (!restaurant) {
    return {
      success: false,
      message: "Save your restaurant details before uploading images.",
    };
  }

  let objectPath: string;

  if (parsed.data.kind === "item") {
    const { data: item, error: itemError } = await supabase
      .from("menu_items")
      .select("id")
      .eq("id", parsed.data.itemId)
      .eq("restaurant_id", restaurant.id)
      .maybeSingle();

    if (itemError) {
      throw new Error(`Could not verify the menu item: ${itemError.message}`);
    }
    if (!item) {
      return {
        success: false,
        message: "That menu item was not found in your restaurant.",
      };
    }

    objectPath = `${restaurant.id}/items/${item.id}.webp`;
  } else {
    objectPath = `${restaurant.id}/${parsed.data.kind}.webp`;
  }

  const publicUrl = new URL(
    supabase.storage.from("restaurant-images").getPublicUrl(objectPath).data.publicUrl,
  );
  publicUrl.searchParams.set("v", Date.now().toString());
  const imageUrl = publicUrl.toString();

  if (parsed.data.kind === "item") {
    const { error } = await supabase
      .from("menu_items")
      .update({ image_url: imageUrl })
      .eq("id", parsed.data.itemId)
      .eq("restaurant_id", restaurant.id);

    if (error) {
      throw new Error(`Could not save the menu item photo: ${error.message}`);
    }

    revalidatePath("/dashboard/menu");
    if (restaurant.slug) {
      revalidatePath(`/menu/${restaurant.slug}`);
    }
  } else {
    const imageColumn = parsed.data.kind === "logo" ? "logo_url" : "cover_url";
    const { error } = await supabase
      .from("restaurants")
      .update({ [imageColumn]: imageUrl })
      .eq("id", restaurant.id)
      .eq("owner_id", user.id);

    if (error) {
      throw new Error(`Could not save the restaurant image: ${error.message}`);
    }

    revalidatePath("/dashboard/restaurant");
    if (restaurant.slug) {
      revalidatePath(`/menu/${restaurant.slug}`);
    }
  }

  return { success: true, publicUrl: imageUrl };
}
