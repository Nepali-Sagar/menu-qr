export type RestaurantTheme = "warm-cafe" | "bold-street";
export type MenuLanguage = "en" | "ne";

export type LocalizedText = {
  text: string;
  lang: MenuLanguage;
};

export type PublicRestaurant = {
  id: string;
  slug: string;
  name: string | null;
  name_ne: string | null;
  description: string | null;
  description_ne: string | null;
  logo_url: string | null;
  cover_url: string | null;
  address: string | null;
  phone: string | null;
  opening_hours: string | null;
  theme: RestaurantTheme;
};

export type PublicCategory = {
  id: string;
  name: string;
  name_ne: string | null;
  sort_order: number;
};

export type PublicMenuItem = {
  id: string;
  category_id: string;
  name: string;
  name_ne: string | null;
  description: string | null;
  description_ne: string | null;
  price: number | string;
  image_url: string | null;
  is_available: boolean;
  sort_order: number;
};

export type PublicMenuData = {
  restaurant: PublicRestaurant;
  categories: PublicCategory[];
  items: PublicMenuItem[];
};

export function getLocalizedText(
  english: string | null,
  nepali: string | null,
  language: MenuLanguage,
): LocalizedText | null {
  if (language === "ne" && nepali?.trim()) {
    return { text: nepali.trim(), lang: "ne" };
  }

  if (english?.trim()) {
    return { text: english.trim(), lang: "en" };
  }

  return null;
}
