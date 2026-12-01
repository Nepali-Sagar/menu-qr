import Image from "next/image";
import { Archivo_Black, Nunito } from "next/font/google";
import { ShareMenuButtons } from "@/components/share-menu-buttons";
import { getPublicMenuUrl } from "@/lib/public-menu-url";
import { formatPrice, getTelephoneHref, groupItemsByCategory } from "../menu-format";
import type { MenuLanguage, PublicMenuData } from "../types";
import { devanagariFont } from "../language-font";
import { MenuLanguageToggle } from "../language-toggle";
import { LocalizedMenuText } from "../localized-menu-text";

const archivoBlack = Archivo_Black({
  weight: "400",
  variable: "--font-bold-heading",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

const nunito = Nunito({
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-bold-body",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

export function BoldStreetMenu({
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
      className={`${archivoBlack.variable} ${nunito.variable} ${devanagariFont.variable} menu-theme-bold min-h-screen`}
    >
      <div className="mx-auto min-h-screen max-w-6xl shadow-sm">
        {restaurant.cover_url ? (
          <div className="relative h-40 w-full overflow-hidden border-b-4 border-black bg-[#FFD23F] sm:h-56">
            <Image
              alt=""
              className="h-full w-full object-cover"
              height={600}
              priority
              sizes="(max-width: 1152px) 100vw, 1152px"
              src={restaurant.cover_url}
              width={1536}
            />
          </div>
        ) : null}
        <header className="border-b-4 border-black bg-[#FFD23F] px-4 pb-5 pt-4 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="relative -mt-2 flex size-20 shrink-0 rotate-[-5deg] items-center justify-center overflow-hidden border-4 border-black bg-white text-2xl font-extrabold shadow-[4px_4px_0_#141414]">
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
              variant="bold"
            />
          </div>
          <h1 className="menu-heading mt-4 text-3xl leading-tight sm:text-4xl">
            <LocalizedMenuText
              english={restaurant.name || "Restaurant"}
              nepali={restaurant.name_ne}
            />
          </h1>
          {(restaurant.description || restaurant.description_ne) && (
            <p className="mt-2 max-w-3xl whitespace-pre-line text-[#141414]">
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
                  <dt className="font-extrabold" lang="en">Opening hours</dt>
                  <dd className="mt-1 whitespace-pre-line" lang="en">{restaurant.opening_hours}</dd>
                </div>
              )}
              {restaurant.phone && telephoneHref && (
                <div>
                  <dt className="font-extrabold" lang="en">Phone</dt>
                  <dd className="mt-1">
                    <a
                      className="inline-flex min-h-11 items-center underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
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
                  <dt className="font-extrabold" lang="en">Address</dt>
                  <dd className="mt-1 whitespace-pre-line" lang="en">{restaurant.address}</dd>
                </div>
              )}
            </dl>
          )}
          <div className="mt-4">
            <ShareMenuButtons
              title={restaurant.name || "Restaurant"}
              url={getPublicMenuUrl(restaurant.slug, initialLanguage)}
              useCurrentPageUrl
              variant="bold"
            />
          </div>
        </header>

        {categories.length > 0 && (
          <nav
            aria-label="Menu categories"
            className="sticky top-0 z-10 border-b-2 border-black bg-[#FFF6D6] px-2"
            lang="en"
          >
            <ul className="flex gap-2 overflow-x-auto py-2">
              {categories.map((category) => (
                  <li className="shrink-0" key={category.id}>
                    <a
                      className="inline-flex min-h-11 items-center rounded-lg border-2 border-black bg-[#FFD23F] px-4 text-sm font-extrabold hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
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

        <div className="space-y-8 px-3 py-7 sm:px-6 sm:py-8">
          {categories.length === 0 ? (
            <p className="border-2 border-black bg-white p-6 text-center" lang="en">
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
                  <h2 className="menu-heading border-b-2 border-black pb-2 text-xl">
                    <LocalizedMenuText
                      english={category.name}
                      nepali={category.name_ne}
                    />
                  </h2>
                  {categoryItems.length === 0 ? (
                    <p className="py-4 text-sm" lang="en">
                      No items in this category yet.
                    </p>
                  ) : (
                    <ul className="grid grid-cols-2 gap-3 pt-4 sm:gap-4">
                      {categoryItems.map((item) => {
                        return (
                          <li key={item.id}>
                            <article
                              className={`h-full overflow-hidden border-[3px] border-black ${
                                item.is_available ? "bg-[#FFFDf5]" : "bg-[#DEDEDE]"
                              }`}
                            >
                              {item.image_url ? (
                                <div className="relative h-28 w-full bg-[#FFD23F]">
                                  <Image
                                    alt=""
                                    className={`h-28 w-full object-cover ${item.is_available ? "" : "grayscale"}`}
                                    height={224}
                                    loading="lazy"
                                    sizes="(max-width: 640px) calc((100vw - 36px) / 2), (max-width: 1152px) calc((100vw - 64px) / 2), 544px"
                                    src={item.image_url}
                                    width={720}
                                  />
                                </div>
                              ) : (
                                <div className="menu-heading flex h-28 items-center justify-center bg-[#FFD23F] text-4xl">
                                  <LocalizedMenuText
                                    ariaHidden
                                    initialOnly
                                    english={item.name}
                                    nepali={item.name_ne}
                                  />
                                </div>
                              )}
                              <div className="flex h-full flex-col p-2.5 sm:p-3">
                                <h3 className="menu-heading text-base leading-tight">
                                  <LocalizedMenuText
                                    english={item.name}
                                    nepali={item.name_ne}
                                  />
                                </h3>
                                {(item.description || item.description_ne) && (
                                  <p className="mt-2 whitespace-pre-line text-sm leading-snug text-[#303030]">
                                    <LocalizedMenuText
                                      english={item.description}
                                      nepali={item.description_ne}
                                    />
                                  </p>
                                )}
                                <p className="mt-3 inline-flex min-h-9 w-fit max-w-full items-center bg-[#D62F22] px-2.5 text-sm font-extrabold tabular-nums text-white" lang="en">
                                  {formatPrice(item.price)}
                                </p>
                                {!item.is_available && (
                                  <span className="mt-2 inline-flex min-h-8 w-fit items-center bg-[#141414] px-2.5 text-xs font-extrabold text-white" lang="en">
                                    Sold out
                                  </span>
                                )}
                              </div>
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
