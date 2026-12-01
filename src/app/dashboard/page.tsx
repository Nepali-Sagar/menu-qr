import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  createSupabaseServerClient,
  getSupabaseUser,
} from "@/lib/supabase/server";

type ChecklistItemProps = {
  title: string;
  detail: string;
  complete: boolean;
  href?: string;
};

function ChecklistItem({ title, detail, complete, href }: ChecklistItemProps) {
  const content = (
    <div className="flex items-start gap-3">
      <span
        aria-label={complete ? "Complete" : "Not complete"}
        className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
          complete ? "bg-green-100 text-green-800" : "bg-stone-100 text-stone-500"
        }`}
      >
        {complete ? "✓" : "·"}
      </span>
      <span>
        <span className="block font-medium">{title}</span>
        <span className="mt-1 block text-sm leading-5 text-muted-foreground">
          {detail}
        </span>
      </span>
    </div>
  );

  return (
    <li className="rounded-xl border bg-white p-4">
      {href ? (
        <Link className="block rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring" href={href}>
          {content}
        </Link>
      ) : (
        content
      )}
    </li>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <p className="mx-auto max-w-3xl py-10 text-sm text-muted-foreground">
          Loading your dashboard…
        </p>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const user = await getSupabaseUser(supabase);
  if (!user) {
    redirect("/login");
  }

  const { data: restaurant, error: restaurantError } = await supabase
    .from("restaurants")
    .select("id, name, slug, is_published")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (restaurantError) {
    throw new Error(`Could not load your restaurant: ${restaurantError.message}`);
  }

  let categoryCount = 0;
  let availableItemCount = 0;

  if (restaurant) {
    const [{ count: categories, error: categoryError }, { count: items, error: itemError }] =
      await Promise.all([
        supabase
          .from("categories")
          .select("id", { count: "exact", head: true })
          .eq("restaurant_id", restaurant.id),
        supabase
          .from("menu_items")
          .select("id", { count: "exact", head: true })
          .eq("restaurant_id", restaurant.id)
          .eq("is_available", true),
      ]);

    if (categoryError) {
      throw new Error(`Could not check your categories: ${categoryError.message}`);
    }
    if (itemError) {
      throw new Error(`Could not check your menu items: ${itemError.message}`);
    }

    categoryCount = categories ?? 0;
    availableItemCount = items ?? 0;
  }

  const detailsComplete = Boolean(restaurant?.name && restaurant.slug);
  const published = restaurant?.is_published ?? false;
  const checklist: ChecklistItemProps[] = [
    {
      title: "Add restaurant details",
      detail: detailsComplete
        ? `${restaurant?.name} · /menu/${restaurant?.slug}`
        : "Add your restaurant name and choose its permanent menu address.",
      complete: detailsComplete,
      href: "/dashboard/restaurant",
    },
    {
      title: "Add a category",
      detail: categoryCount
        ? `${categoryCount} ${categoryCount === 1 ? "category" : "categories"} added.`
        : "Create a category such as Momo, Drinks, or Main dishes.",
      complete: categoryCount > 0,
    },
    {
      title: "Add items",
      detail: availableItemCount
        ? `${availableItemCount} available ${availableItemCount === 1 ? "item" : "items"} on your menu.`
        : "Add at least one available menu item before publishing.",
      complete: availableItemCount > 0,
    },
    {
      title: "Publish",
      detail: published
        ? "Your menu is visible to customers."
        : "Publish after your restaurant details and menu are ready.",
      complete: published,
      href: "/dashboard/restaurant",
    },
    {
      title: "Download QR",
      detail: "Create a QR code and print-ready signs for your published menu.",
      complete: false,
      href: "/dashboard/qr",
    },
  ];

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-orange-800">
            Owner dashboard
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            {restaurant?.name ? `Welcome, ${restaurant.name}` : "Welcome to MenuQR"}
          </h1>
          <p className="mt-2 text-muted-foreground">
            Follow these steps to get your digital menu ready.
          </p>
        </div>
        <div
          className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium ${
            published
              ? "bg-green-100 text-green-800"
              : "bg-amber-100 text-amber-900"
          }`}
        >
          <span aria-hidden="true" className="size-2 rounded-full bg-current" />
          {published ? "Published" : "Not published"}
        </div>
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">What to do next</h2>
        <ol className="mt-4 space-y-3">
          {checklist.map((item) => (
            <ChecklistItem key={item.title} {...item} />
          ))}
        </ol>
      </section>

      {!restaurant && (
        <Link
          className="mt-6 inline-flex min-h-12 items-center justify-center rounded-lg bg-orange-800 px-5 font-semibold text-white hover:bg-orange-900"
          href="/dashboard/restaurant"
        >
          Add restaurant details
        </Link>
      )}
    </div>
  );
}
