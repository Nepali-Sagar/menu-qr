"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type RestaurantFormState = {
  kind: "idle" | "success" | "notice" | "error";
  message: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use ${max} characters or fewer.`)
    .transform((value) => value || null);

const restaurantSchema = z.object({
  name: z.string().trim().min(1, "Enter your restaurant name.").max(120),
  name_ne: optionalText(120),
  description: optionalText(500),
  description_ne: optionalText(500),
  address: optionalText(250),
  phone: optionalText(40),
  opening_hours: optionalText(500),
  slug: z
    .string()
    .trim()
    .regex(
      /^[a-z0-9-]{3,40}$/,
      "Use 3–40 lowercase letters, numbers, or hyphens.",
    ),
  theme: z.enum(["warm-cafe", "bold-street"]),
  is_published: z.boolean(),
});

function getString(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function checkRestaurantSlug(slug: string) {
  const parsedSlug = z.string().regex(/^[a-z0-9-]{3,40}$/).safeParse(slug);
  if (!parsedSlug.success) {
    return { status: "invalid" as const };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    throw new Error(`Could not verify your session: ${authError.message}`);
  }
  if (!user) {
    throw new Error("Please log in to check a restaurant address.");
  }

  const { data: available, error } = await supabase.rpc(
    "is_restaurant_slug_available",
    { candidate_slug: parsedSlug.data },
  );

  if (error) {
    throw new Error(`Could not check the restaurant address: ${error.message}`);
  }

  return { status: available ? ("available" as const) : ("taken" as const) };
}

export async function saveRestaurantProfile(
  _previousState: RestaurantFormState,
  formData: FormData,
): Promise<RestaurantFormState> {
  const parsed = restaurantSchema.safeParse({
    name: getString(formData, "name"),
    name_ne: getString(formData, "name_ne"),
    description: getString(formData, "description"),
    description_ne: getString(formData, "description_ne"),
    address: getString(formData, "address"),
    phone: getString(formData, "phone"),
    opening_hours: getString(formData, "opening_hours"),
    slug: getString(formData, "slug"),
    theme: getString(formData, "theme"),
    is_published: formData.get("is_published") === "on",
  });

  if (!parsed.success) {
    return {
      kind: "error",
      message: "Please review the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    throw new Error(`Could not verify your session: ${authError.message}`);
  }
  if (!user) {
    return { kind: "error", message: "Your session expired. Please log in again." };
  }

  const { data: existingRestaurant, error: existingError } = await supabase
    .from("restaurants")
    .select("id, slug, first_published_at")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (existingError) {
    throw new Error(`Could not load your restaurant: ${existingError.message}`);
  }

  if (
    existingRestaurant?.first_published_at &&
    existingRestaurant.slug !== parsed.data.slug
  ) {
    return {
      kind: "error",
      message: "This restaurant has been published, so its web address cannot be changed.",
      fieldErrors: {
        slug: ["Printed QR codes depend on this address."],
      },
    };
  }

  const { data: slugAvailable, error: slugError } = await supabase.rpc(
    "is_restaurant_slug_available",
    { candidate_slug: parsed.data.slug },
  );

  if (slugError) {
    throw new Error(`Could not check the restaurant address: ${slugError.message}`);
  }
  if (!slugAvailable) {
    return {
      kind: "error",
      message: "That web address is already in use. Choose another one.",
      fieldErrors: { slug: ["This address is taken."] },
    };
  }

  let canPublish = parsed.data.is_published;
  let publishBlocker = "";

  if (canPublish) {
    if (!existingRestaurant) {
      canPublish = false;
      publishBlocker = "Add at least one available menu item before publishing.";
    } else {
      const { data: availableItem, error: itemError } = await supabase
        .from("menu_items")
        .select("id")
        .eq("restaurant_id", existingRestaurant.id)
        .eq("is_available", true)
        .limit(1)
        .maybeSingle();

      if (itemError) {
        throw new Error(`Could not check your menu items: ${itemError.message}`);
      }

      if (!availableItem) {
        canPublish = false;
        publishBlocker = "Add at least one available menu item before publishing.";
      }
    }
  }

  const { error: saveError } = await supabase.from("restaurants").upsert(
    {
      owner_id: user.id,
      ...parsed.data,
      is_published: canPublish,
    },
    { onConflict: "owner_id" },
  );

  if (saveError) {
    if (saveError.code === "23505") {
      return {
        kind: "error",
        message: "That web address is already in use. Choose another one.",
        fieldErrors: { slug: ["This address is taken."] },
      };
    }
    throw new Error(`Could not save your restaurant: ${saveError.message}`);
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/restaurant");

  if (publishBlocker) {
    return {
      kind: "notice",
      message: `Your details were saved as a draft. ${publishBlocker}`,
    };
  }

  return { kind: "success", message: "Restaurant details saved." };
}
