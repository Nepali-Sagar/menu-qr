"use client";

import { useActionState, useState } from "react";
import {
  createCategory,
  type MenuActionState,
} from "@/app/dashboard/menu/actions";
import { CategorySection } from "@/components/dashboard/menu/category-section";
import type {
  MenuCategoryRecord,
} from "@/components/dashboard/menu/category-section";
import type { MenuItemRecord } from "@/components/dashboard/menu/menu-item-form";
import { MenuActionMessage } from "@/components/dashboard/menu/action-message";

const initialState: MenuActionState = { kind: "idle", message: "" };
const inputClassName =
  "mt-2 min-h-12 w-full rounded-lg border border-input bg-white px-3 text-base shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring";
const filterInputClassName =
  "mt-2 min-h-12 w-full rounded-lg border border-input bg-white px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function MenuManager({
  categories,
  items,
  restaurantId,
}: {
  categories: MenuCategoryRecord[];
  items: MenuItemRecord[];
  restaurantId: string;
}) {
  const [createState, createAction, isCreating] = useActionState(
    createCategory,
    initialState,
  );
  const [selectedCategoryId, setSelectedCategoryId] = useState("all");
  const [search, setSearch] = useState("");
  const normalizedSearch = search.trim().toLowerCase();
  const activeCategoryId =
    selectedCategoryId === "all" ||
    categories.some((category) => category.id === selectedCategoryId)
      ? selectedCategoryId
      : "all";

  const visibleSections = categories.flatMap((category) => {
    if (activeCategoryId !== "all" && category.id !== activeCategoryId) {
      return [];
    }

    const categoryItems = items.filter((item) => item.category_id === category.id);
    const visibleItems = normalizedSearch
      ? categoryItems.filter((item) =>
          [item.name, item.name_ne, item.description, item.description_ne].some(
            (value) => value?.toLowerCase().includes(normalizedSearch),
          ),
        )
      : categoryItems;

    if (normalizedSearch && visibleItems.length === 0) {
      return [];
    }

    return [{
      category,
      items: visibleItems,
      totalItemCount: categoryItems.length,
    }];
  });

  return (
    <div className="mx-auto max-w-4xl space-y-7">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-orange-800">
          Menu builder
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Categories and items</h1>
        <p className="mt-2 text-muted-foreground">
          Organize dishes into categories, then add names, descriptions, and prices.
        </p>
      </header>

      <section className="rounded-2xl border bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold">Add a category</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Examples: Momo, Drinks, or Main dishes.
        </p>
        <form action={createAction} className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium" htmlFor="new-category-name">
            Category name
            <input
              className={inputClassName}
              id="new-category-name"
              maxLength={100}
              name="name"
              required
            />
            {createState.fieldErrors?.name?.[0] && (
              <span className="mt-1 block text-sm text-red-700">
                {createState.fieldErrors.name[0]}
              </span>
            )}
          </label>
          <label className="block text-sm font-medium" htmlFor="new-category-name-ne">
            Category name in Nepali <span className="font-normal text-muted-foreground">(optional)</span>
            <input
              className={inputClassName}
              id="new-category-name-ne"
              maxLength={100}
              name="name_ne"
            />
            {createState.fieldErrors?.name_ne?.[0] && (
              <span className="mt-1 block text-sm text-red-700">
                {createState.fieldErrors.name_ne[0]}
              </span>
            )}
          </label>
          <div className="sm:col-span-2">
            <button
              className="min-h-12 rounded-lg bg-orange-800 px-5 font-semibold text-white hover:bg-orange-900 disabled:opacity-60"
              disabled={isCreating}
              type="submit"
            >
              {isCreating ? "Adding…" : "Add category"}
            </button>
            <div className="mt-3">
              <MenuActionMessage state={createState} />
            </div>
          </div>
        </form>
      </section>

      {categories.length > 0 ? (
        <div className="space-y-5">
          <div className="grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-2">
            <label className="block text-sm font-medium" htmlFor="menu-item-search">
              Search items
              <input
                className={filterInputClassName}
                id="menu-item-search"
                onChange={(event) => setSearch(event.currentTarget.value)}
                placeholder="Search by item name or description"
                type="search"
                value={search}
              />
            </label>
            <label className="block text-sm font-medium" htmlFor="menu-category-filter">
              Filter by category
              <select
                className={filterInputClassName}
                id="menu-category-filter"
                onChange={(event) => setSelectedCategoryId(event.currentTarget.value)}
                value={activeCategoryId}
              >
                <option value="all">All categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <h2 className="text-lg font-semibold">Your menu</h2>
          {visibleSections.map(({ category, items: visibleItems, totalItemCount }) => (
            <CategorySection
              key={category.id}
              category={category}
              categories={categories}
              index={categories.findIndex((entry) => entry.id === category.id)}
              items={visibleItems}
              isItemSearchActive={Boolean(normalizedSearch)}
              restaurantId={restaurantId}
              totalItemCount={totalItemCount}
            />
          ))}
          {visibleSections.length === 0 && (
            <p className="rounded-xl border border-dashed bg-white p-6 text-center text-sm text-muted-foreground">
              No menu items match your search and category filter.
            </p>
          )}
        </div>
      ) : (
        <section className="rounded-2xl border border-dashed bg-white p-8 text-center">
          <h2 className="font-semibold">No categories yet</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Add your first category above, then put menu items inside it.
          </p>
        </section>
      )}
    </div>
  );
}
