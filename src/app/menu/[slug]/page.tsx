import { createClient } from "@supabase/supabase-js";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { getSupabasePublicConfig } from "@/lib/supabase/env";

type PageProps = {
  params: Promise<{ slug: string }>;
};

type PublicRestaurant = {
  id: string;
  slug: string;
  name: string | null;
  description: string | null;
  logo_url: string | null;
  cover_url: string | null;
  address: string | null;
  phone: string | null;
  opening_hours: string | null;
};

type PublicCategory = {
  id: string;
  name: string;
  sort_order: number;
};

type PublicMenuItem = {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  price: number | string;
  image_url: string | null;
  is_available: boolean;
  sort_order: number;
};

type PublicMenuData = {
  restaurant: PublicRestaurant;
  categories: PublicCategory[];
  items: PublicMenuItem[];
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

async function getPublishedRestaurant(slug: string) {
  "use cache";

  const supabase = createAnonymousSupabaseClient();
  const { data, error } = await supabase
    .from("restaurants")
    .select("id, slug, name, description, logo_url, cover_url, address, phone, opening_hours")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load the public restaurant: ${error.message}`);
  }

  return data as PublicRestaurant | null;
}

async function getPublicMenu(slug: string): Promise<PublicMenuData | null> {
  const restaurant = await getPublishedRestaurant(slug);
  if (!restaurant) {
    return null;
  }

  const supabase = createAnonymousSupabaseClient();
  const [categoryResult, itemResult] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name, sort_order")
      .eq("restaurant_id", restaurant.id)
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true }),
    supabase
      .from("menu_items")
      .select("id, category_id, name, description, price, image_url, is_available, sort_order")
      .eq("restaurant_id", restaurant.id)
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true }),
  ]);

  if (categoryResult.error) {
    throw new Error(
      `Could not load public menu categories: ${categoryResult.error.message}`,
    );
  }
  if (itemResult.error) {
    throw new Error(`Could not load public menu items: ${itemResult.error.message}`);
  }

  return {
    restaurant,
    categories: (categoryResult.data ?? []) as PublicCategory[],
    items: (itemResult.data ?? []) as PublicMenuItem[],
  };
}

function formatPrice(price: number | string) {
  return `Rs. ${new Intl.NumberFormat("en-NP", {
    maximumFractionDigits: 2,
  }).format(Number(price))}`;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const restaurant = await getPublishedRestaurant(slug);
  if (!restaurant) {
    notFound();
  }

  const name = restaurant.name || "Restaurant";
  const description =
    restaurant.description || `Browse the menu for ${name}.`;
  const images = restaurant.cover_url ? [restaurant.cover_url] : undefined;

  return {
    title: `${name} menu`,
    description,
    openGraph: {
      title: `${name} menu`,
      description,
      type: "website",
      images,
    },
    twitter: {
      card: images ? "summary_large_image" : "summary",
      title: `${name} menu`,
      description,
      images,
    },
  };
}

export default function PublicMenuPage({ params }: PageProps) {
  return (
    <Suspense fallback={<MenuLoading />}>
      <PublicMenuRequest params={params} />
    </Suspense>
  );
}

function MenuLoading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-50 px-4 text-sm text-stone-600">
      Loading menu…
    </main>
  );
}

async function PublicMenuRequest({ params }: PageProps) {
  const { slug } = await params;
  await connection();
  const menu = await getPublicMenu(slug);
  if (!menu) {
    notFound();
  }

  return <PublicMenuContent menu={menu} />;
}

function PublicMenuContent({ menu }: { menu: PublicMenuData }) {
  const { restaurant, categories, items } = menu;
  const restaurantName = restaurant.name || "Restaurant";
  const itemsByCategory = new Map<string, PublicMenuItem[]>(
    categories.map((category) => [category.id, []]),
  );

  for (const item of items) {
    itemsByCategory.get(item.category_id)?.push(item);
  }

  const telephoneHref = restaurant.phone?.replace(/[^\d+]/g, "");

  return (
    <main className="min-h-screen bg-stone-50 text-stone-950">
      <div className="mx-auto min-h-screen max-w-3xl bg-white shadow-sm">
        <header>
          {restaurant.cover_url ? (
            <div className="relative h-48 w-full overflow-hidden bg-stone-200 sm:h-64">
              <Image
                alt=""
                className="object-cover"
                fill
                priority
                sizes="(max-width: 768px) 100vw, 768px"
                src={restaurant.cover_url}
                unoptimized
              />
            </div>
          ) : (
            <div aria-hidden="true" className="h-36 bg-stone-200 sm:h-48" />
          )}

          <div className="px-4 pb-6 sm:px-6">
            <div className="-mt-10 flex size-20 items-center justify-center overflow-hidden rounded-xl border-4 border-white bg-stone-100 text-2xl font-semibold text-stone-600 shadow-sm">
              {restaurant.logo_url ? (
                <Image
                  alt={`${restaurantName} logo`}
                  className="size-full object-cover"
                  height={80}
                  src={restaurant.logo_url}
                  unoptimized
                  width={80}
                />
              ) : (
                <span aria-hidden="true">{restaurantName.slice(0, 1).toUpperCase()}</span>
              )}
            </div>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight">{restaurantName}</h1>
            {restaurant.description && (
              <p className="mt-2 whitespace-pre-line text-stone-600">
                {restaurant.description}
              </p>
            )}

            {(restaurant.opening_hours || restaurant.phone || restaurant.address) && (
              <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
                {restaurant.opening_hours && (
                  <div>
                    <dt className="font-semibold">Opening hours</dt>
                    <dd className="mt-1 whitespace-pre-line text-stone-600">
                      {restaurant.opening_hours}
                    </dd>
                  </div>
                )}
                {restaurant.phone && telephoneHref && (
                  <div>
                    <dt className="font-semibold">Phone</dt>
                    <dd className="mt-1">
                      <a
                        className="min-h-11 inline-flex items-center text-orange-900 underline underline-offset-2"
                        href={`tel:${telephoneHref}`}
                      >
                        {restaurant.phone}
                      </a>
                    </dd>
                  </div>
                )}
                {restaurant.address && (
                  <div>
                    <dt className="font-semibold">Address</dt>
                    <dd className="mt-1 whitespace-pre-line text-stone-600">
                      {restaurant.address}
                    </dd>
                  </div>
                )}
              </dl>
            )}
          </div>
        </header>

        {categories.length > 0 && (
          <nav
            aria-label="Menu categories"
            className="sticky top-0 z-10 border-y bg-white/95 px-2 shadow-sm backdrop-blur"
          >
            <ul className="flex gap-2 overflow-x-auto py-2">
              {categories.map((category) => (
                <li className="shrink-0" key={category.id}>
                  <a
                    className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium text-stone-700 hover:bg-stone-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-800"
                    href={`#category-${category.id}`}
                  >
                    {category.name}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <div className="space-y-8 px-4 py-8 sm:px-6">
          {categories.length === 0 ? (
            <p className="rounded-xl border bg-stone-50 p-6 text-center text-stone-600">
              This menu is being updated. Please check back soon.
            </p>
          ) : (
            categories.map((category) => {
              const categoryItems = itemsByCategory.get(category.id) ?? [];

              return (
                <section
                  className="scroll-mt-20"
                  id={`category-${category.id}`}
                  key={category.id}
                >
                  <h2 className="border-b pb-3 text-xl font-semibold">{category.name}</h2>
                  {categoryItems.length === 0 ? (
                    <p className="py-4 text-sm text-stone-600">No items in this category yet.</p>
                  ) : (
                    <ul className="divide-y">
                      {categoryItems.map((item) => (
                        <li className="py-4" key={item.id}>
                          <article className="relative rounded-xl border bg-white p-3 sm:p-4">
                            <div
                              className={`flex gap-4 ${
                                item.is_available ? "" : "opacity-60"
                              }`}
                            >
                              {item.image_url && (
                                <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-stone-100 sm:size-24">
                                  <Image
                                    alt=""
                                    className="object-cover"
                                    fill
                                    sizes="96px"
                                    src={item.image_url}
                                    unoptimized
                                  />
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <h3 className="font-semibold">{item.name}</h3>
                                  <p className="shrink-0 font-semibold tabular-nums">
                                    {formatPrice(item.price)}
                                  </p>
                                </div>
                                {item.description && (
                                  <p className="mt-1 whitespace-pre-line text-sm text-stone-600">
                                    {item.description}
                                  </p>
                                )}
                              </div>
                            </div>
                            {!item.is_available && (
                              <span className="mt-3 inline-flex min-h-8 items-center rounded-full bg-red-100 px-3 text-xs font-semibold text-red-900">
                                Sold out
                              </span>
                            )}
                          </article>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              );
            })
          )}
        </div>
      </div>
    </main>
  );
}
