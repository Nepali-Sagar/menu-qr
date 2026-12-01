import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { MenuManager } from "@/components/dashboard/menu-manager";
import { createSupabaseServerClient, getSupabaseUser } from "@/lib/supabase/server";

export default function DashboardMenuPage() {
  return (
    <Suspense
      fallback={
        <p className="mx-auto max-w-4xl py-10 text-sm text-muted-foreground">
          Loading your menu…
        </p>
      }
    >
      <DashboardMenuContent />
    </Suspense>
  );
}

async function DashboardMenuContent() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const user = await getSupabaseUser(supabase);

  if (!user) {
    redirect("/login");
  }

  const { data: restaurant, error: restaurantError } = await supabase
    .from("restaurants")
    .select("id")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (restaurantError) {
    throw new Error(`Could not load your restaurant: ${restaurantError.message}`);
  }

  if (!restaurant) {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border bg-white p-6 sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-orange-800">
          Menu builder
        </p>
        <h1 className="mt-2 text-2xl font-semibold">Add your restaurant first</h1>
        <p className="mt-2 text-muted-foreground">
          Save your restaurant details before creating menu categories and items.
        </p>
        <Link
          className="mt-5 inline-flex min-h-12 items-center justify-center rounded-lg bg-orange-800 px-5 font-semibold text-white hover:bg-orange-900"
          href="/dashboard/restaurant"
        >
          Set up restaurant
        </Link>
      </section>
    );
  }

  const [categoryResult, itemResult] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name, name_ne, sort_order, is_active")
      .eq("restaurant_id", restaurant.id)
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true }),
    supabase
      .from("menu_items")
      .select(
        "id, category_id, name, name_ne, description, description_ne, price, image_url, is_available",
      )
      .eq("restaurant_id", restaurant.id)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true })
      .order("id", { ascending: true }),
  ]);

  if (categoryResult.error) {
    throw new Error(`Could not load your categories: ${categoryResult.error.message}`);
  }
  if (itemResult.error) {
    throw new Error(`Could not load your menu items: ${itemResult.error.message}`);
  }

  return (
    <MenuManager
      categories={categoryResult.data ?? []}
      items={itemResult.data ?? []}
      restaurantId={restaurant.id}
    />
  );
}
