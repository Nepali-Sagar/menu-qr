import { RestaurantForm, type RestaurantProfile } from "@/components/dashboard/restaurant-form";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
  createSupabaseServerClient,
  getSupabaseUser,
} from "@/lib/supabase/server";

export default function RestaurantProfilePage() {
  return (
    <Suspense
      fallback={
        <p className="mx-auto max-w-3xl py-10 text-sm text-muted-foreground">
          Loading your restaurant profile…
        </p>
      }
    >
      <RestaurantProfileContent />
    </Suspense>
  );
}

async function RestaurantProfileContent() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const user = await getSupabaseUser(supabase);
  if (!user) {
    redirect("/login");
  }

  const { data: restaurant, error } = await supabase
    .from("restaurants")
    .select(
      "id, name, name_ne, slug, description, description_ne, address, phone, opening_hours, theme, is_published, first_published_at",
    )
    .eq("owner_id", user.id)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load your restaurant: ${error.message}`);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-7">
        <p className="text-sm font-semibold uppercase tracking-wide text-orange-800">
          Restaurant profile
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          Your restaurant
        </h1>
        <p className="mt-2 text-muted-foreground">
          Add the details customers will see on your menu.
        </p>
      </div>
      <RestaurantForm restaurant={restaurant as RestaurantProfile | null} />
    </div>
  );
}
