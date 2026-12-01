import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { getPublishedMenu, getPublishedRestaurant } from "./menu-data";
import type { MenuLanguage } from "./types";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string | string[] }>;
};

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

export default function PublicMenuPage({ params, searchParams }: PageProps) {
  return (
    <Suspense fallback={<MenuLoading />}>
      <PublicMenuRequest params={params} searchParams={searchParams} />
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

async function PublicMenuRequest({ params, searchParams }: PageProps) {
  await connection();
  const [{ slug }, { lang }, cookieStore] = await Promise.all([
    params,
    searchParams,
    cookies(),
  ]);
  const requestedLanguage = typeof lang === "string" ? lang : null;
  const savedLanguage = cookieStore.get("menuqr-language")?.value;
  const initialLanguage: MenuLanguage =
    requestedLanguage === "ne" || requestedLanguage === "en"
      ? requestedLanguage
      : savedLanguage === "ne"
        ? "ne"
        : "en";
  const menu = await getPublishedMenu(slug);
  if (!menu) {
    notFound();
  }

  if (menu.restaurant.theme === "bold-street") {
    const { BoldStreetMenu } = await import("./themes/bold-street-menu");
    return <BoldStreetMenu initialLanguage={initialLanguage} menu={menu} />;
  }

  const { WarmCafeMenu } = await import("./themes/warm-cafe-menu");
  return <WarmCafeMenu initialLanguage={initialLanguage} menu={menu} />;
}
