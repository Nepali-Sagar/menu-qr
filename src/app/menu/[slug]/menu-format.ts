import type { PublicCategory, PublicMenuItem } from "./types";

export function formatPrice(price: number | string) {
  return `Rs. ${new Intl.NumberFormat("en-NP", {
    maximumFractionDigits: 2,
  }).format(Number(price))}`;
}

export function groupItemsByCategory(
  categories: PublicCategory[],
  items: PublicMenuItem[],
) {
  const groupedItems = new Map<string, PublicMenuItem[]>(
    categories.map((category) => [category.id, []]),
  );

  for (const item of items) {
    groupedItems.get(item.category_id)?.push(item);
  }

  return groupedItems;
}

export function getTelephoneHref(phone: string | null) {
  return phone?.replace(/[^\d+]/g, "") || null;
}
