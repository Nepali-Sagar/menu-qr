import Image from "next/image";
import { DM_Sans, Fraunces } from "next/font/google";
import { ShareMenuButtons } from "@/components/share-menu-buttons";
import { getPublicMenuUrl } from "@/lib/public-menu-url";
import { formatPrice, getTelephoneHref, groupItemsByCategory } from "../menu-format";
import type { MenuLanguage, PublicMenuData } from "../types";
import { devanagariFont } from "../language-font";
import { MenuLanguageToggle } from "../language-toggle";
import { LocalizedMenuText } from "../localized-menu-text";

const fraunces = Fraunces({
  weight: ["400", "500", "600", "700"],
  variable: "--font-warm-heading",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

const dmSans = DM_Sans({
  weight: ["400", "500", "600", "700"],
  variable: "--font-warm-body",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

export function WarmCafeMenu({
  initialLanguage,
  menu,
}: {
  initialLanguage: MenuLanguage;
  menu: PublicMenuData;
}) {
  const { restaurant, categories, items } = menu;
  const telephoneHref = getTelephoneHref(restaurant.phone);
  const itemsByCategory = groupItemsByCategory(categories, items);

  return (
    <main
      data-menu-language={initialLanguage}
      id="public-menu"
      className={`${fraunces.variable} ${dmSans.variable} ${devanagariFont.variable} menu-theme-warm min-h-screen`}
    >
      <div className="mx-auto min-h-screen max-w-3xl shadow-sm">
        <header>
          {restaurant.cover_url ? (
            <div className="relative h-48 w-full overflow-hidden bg-[var(--menu-chips)] sm:h-64">
              <Image
                alt=""
                className="h-full w-full object-cover"
                height={600}
                priority
                sizes="(max-width: 768px) 100vw, 768px"
                src={restaurant.cover_url}
                width={1600}
              />
            </div>
          ) : (
            <div aria-hidden="true" className="h-36 bg-[var(--menu-chips)] sm:h-48" />
          )}

          <div className="px-4 pb-6 sm:px-6">
            <div className="-mt-11 flex items-end justify-between gap-3">
              <div className="flex size-[88px] shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-[var(--menu-card)] bg-[var(--menu-chips)] text-2xl font-semibold shadow-sm">
                {restaurant.logo_url ? (
                  <Image
                    alt=""
                    className="size-full object-cover"
                    height={80}
                    loading="lazy"
                    sizes="80px"
                    src={restaurant.logo_url}
                    width={80}
                  />
                ) : (
                  <LocalizedMenuText
                    ariaHidden
                    className="text-2xl"
                    english={restaurant.name || "Restaurant"}
                    initialOnly
                    nepali={restaurant.name_ne}
                  />
                )}
              </div>
              <MenuLanguageToggle
                initialLanguage={initialLanguage}
                variant="warm"
              />
            </div>
            <h1 className="menu-heading mt-3 text-3xl font-semibold tracking-tight">
              <LocalizedMenuText
                english={restaurant.name || "Restaurant"}
                nepali={restaurant.name_ne}
              />
            </h1>
            {(restaurant.description || restaurant.description_ne) && (
              <p className="mt-2 whitespace-pre-line text-[var(--menu-muted)]">
                <LocalizedMenuText
                  english={restaurant.description}
                  nepali={restaurant.description_ne}
                />
              </p>
            )}

            {(restaurant.opening_hours || restaurant.phone || restaurant.address) && (
              <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
                {restaurant.opening_hours && (
                  <div>
                    <dt className="font-semibold" lang="en">Opening hours</dt>
                    <dd className="mt-1 whitespace-pre-line text-[var(--menu-muted)]" lang="en">
                      {restaurant.opening_hours}
                    </dd>
                  </div>
                )}
                {restaurant.phone && telephoneHref && (
                  <div>
                    <dt className="font-semibold" lang="en">Phone</dt>
                    <dd className="mt-1">
                      <a
                        className="inline-flex min-h-11 items-center text-[var(--menu-accent)] underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                        href={`tel:${telephoneHref}`}
                        lang="en"
                      >
                        {restaurant.phone}
                      </a>
                    </dd>
                  </div>
                )}
                {restaurant.address && (
                  <div>
                    <dt className="font-semibold" lang="en">Address</dt>
                    <dd className="mt-1 whitespace-pre-line text-[var(--menu-muted)]" lang="en">
                      {restaurant.address}
                    </dd>
                  </div>
                )}
              </dl>
            )}
            <div className="mt-4">
              <ShareMenuButtons
                title={restaurant.name || "Restaurant"}
                url={getPublicMenuUrl(restaurant.slug, initialLanguage)}
                useCurrentPageUrl
                variant="warm"
              />
            </div>
          </div>
        </header>

        {categories.length > 0 && (
          <nav
            aria-label="Menu categories"
            className="sticky top-0 z-10 border-y border-[var(--menu-chips)] bg-[var(--menu-background)] px-2 shadow-sm"
            lang="en"
          >
            <ul className="flex gap-2 overflow-x-auto py-2">
              {categories.map((category) => (
                  <li className="shrink-0" key={category.id}>
                    <a
                      className="inline-flex min-h-11 items-center rounded-full bg-[var(--menu-chips)] px-4 text-sm font-medium hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--menu-accent)]"
                      href={`#category-${category.id}`}
                    >
                      <LocalizedMenuText
                        english={category.name}
                        nepali={category.name_ne}
                      />
                    </a>
                  </li>
              ))}
            </ul>
          </nav>
        )}

        <div className="space-y-8 px-4 py-8 sm:px-6">
          {categories.length === 0 ? (
            <p className="rounded-xl border border-[var(--menu-chips)] bg-[var(--menu-card)] p-6 text-center text-[var(--menu-muted)]" lang="en">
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
                  <h2 className="menu-heading border-b border-[var(--menu-chips)] pb-3 text-xl font-semibold">
                    <LocalizedMenuText
                      english={category.name}
                      nepali={category.name_ne}
                    />
                  </h2>
                  {categoryItems.length === 0 ? (
                    <p className="py-4 text-sm text-[var(--menu-muted)]" lang="en">
                      No items in this category yet.
                    </p>
                  ) : (
                    <ul className="space-y-3 pt-4">
                      {categoryItems.map((item) => {
                        return (
                          <li key={item.id}>
                            <article className="rounded-[18px] border border-[var(--menu-chips)] bg-[var(--menu-card)] p-3">
                              <div className={item.is_available ? "" : "opacity-60"}>
                                <div className="flex gap-3">
                                  {item.image_url ? (
                                    <div className="relative size-[84px] shrink-0 overflow-hidden rounded-xl bg-[var(--menu-chips)]">
                                      <Image
                                        alt=""
                                        className="size-full object-cover"
                                        height={84}
                                        loading="lazy"
                                        sizes="84px"
                                        src={item.image_url}
                                        width={84}
                                      />
                                    </div>
                                  ) : (
                                    <div className="menu-heading flex size-[84px] shrink-0 items-center justify-center rounded-xl bg-[var(--menu-chips)] text-2xl">
                                      <LocalizedMenuText
                                        ariaHidden
                                        initialOnly
                                        english={item.name}
                                        nepali={item.name_ne}
                                      />
                                    </div>
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-start justify-between gap-x-3">
                                      <h3 className="min-w-0 flex-1 font-semibold">
                                        <LocalizedMenuText
                                          english={item.name}
                                          nepali={item.name_ne}
                                        />
                                      </h3>
                                      <p
                                        className="shrink-0 font-semibold tabular-nums text-[var(--menu-accent)]"
                                        lang="en"
                                      >
                                        {formatPrice(item.price)}
                                      </p>
                                    </div>
                                    {(item.description || item.description_ne) && (
                                      <p className="mt-1 whitespace-pre-line text-sm text-[var(--menu-muted)]">
                                        <LocalizedMenuText
                                          english={item.description}
                                          nepali={item.description_ne}
                                        />
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </div>
                              {!item.is_available && (
                                <span
                                  className="mt-3 inline-flex min-h-8 items-center rounded-full border border-[var(--menu-accent)] px-3 text-xs font-semibold text-[var(--menu-accent)]"
                                  lang="en"
                                >
                                  Not available today
                                </span>
                              )}
                            </article>
                          </li>
                        );
                      })}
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
