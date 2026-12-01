"use client";

import { useActionState, useState } from "react";
import {
  deleteCategory,
  moveCategory,
  setCategoryActive,
  updateCategory,
  type MenuActionState,
} from "@/app/dashboard/menu/actions";
import { MenuActionMessage } from "@/components/dashboard/menu/action-message";
import {
  MenuItemForm,
  type MenuCategoryOption,
  type MenuItemRecord,
} from "@/components/dashboard/menu/menu-item-form";
import { MenuItemRow } from "@/components/dashboard/menu/menu-item-row";

export type MenuCategoryRecord = MenuCategoryOption & {
  name_ne: string | null;
  sort_order: number;
  is_active: boolean;
};

const initialState: MenuActionState = { kind: "idle", message: "" };
const inputClassName =
  "mt-2 min-h-12 w-full rounded-lg border border-input bg-white px-3 text-base shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring";

export function CategorySection({
  category,
  categories,
  items,
  index,
  restaurantId,
  totalItemCount,
  isItemSearchActive,
}: {
  category: MenuCategoryRecord;
  categories: MenuCategoryRecord[];
  items: MenuItemRecord[];
  index: number;
  restaurantId: string;
  totalItemCount: number;
  isItemSearchActive: boolean;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [updateState, updateAction, isUpdating] = useActionState(
    updateCategory,
    initialState,
  );
  const [deleteState, deleteAction, isDeleting] = useActionState(
    deleteCategory,
    initialState,
  );
  const [activeState, activeAction, isChangingActive] = useActionState(
    setCategoryActive,
    initialState,
  );
  const [moveState, moveAction, isMoving] = useActionState(
    moveCategory,
    initialState,
  );

  return (
    <section className="rounded-2xl border bg-white p-4 shadow-sm sm:p-5">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="break-words text-xl font-semibold">{category.name}</h2>
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                category.is_active
                  ? "bg-green-100 text-green-800"
                  : "bg-stone-100 text-stone-700"
              }`}
            >
              {category.is_active ? "Active" : "Inactive"}
            </span>
          </div>
          {category.name_ne && (
            <p className="mt-1 text-sm text-muted-foreground">{category.name_ne}</p>
          )}
          <p className="mt-1 text-sm text-muted-foreground">
            {isItemSearchActive
              ? `Showing ${items.length} of ${totalItemCount} items`
              : `${totalItemCount} ${totalItemCount === 1 ? "item" : "items"}`}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <form action={moveAction}>
            <input type="hidden" name="category_id" value={category.id} />
            <input type="hidden" name="direction" value="up" />
            <button
              aria-label={`Move ${category.name} up`}
              className="min-h-11 rounded-lg border px-3 text-sm font-medium hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
              disabled={isMoving || index === 0}
              type="submit"
            >
              Move up
            </button>
          </form>
          <form action={moveAction}>
            <input type="hidden" name="category_id" value={category.id} />
            <input type="hidden" name="direction" value="down" />
            <button
              aria-label={`Move ${category.name} down`}
              className="min-h-11 rounded-lg border px-3 text-sm font-medium hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
              disabled={isMoving || index === categories.length - 1}
              type="submit"
            >
              Move down
            </button>
          </form>
        </div>
      </header>

      <div className="mt-4 flex flex-wrap gap-2 border-t pt-4">
        <button
          className="min-h-11 rounded-lg border px-4 text-sm font-medium hover:bg-muted"
          onClick={() => setIsEditing((editing) => !editing)}
          type="button"
        >
          {isEditing ? "Close category editor" : "Edit category"}
        </button>
        <form action={activeAction}>
          <input type="hidden" name="category_id" value={category.id} />
          <input
            type="hidden"
            name="is_active"
            value={category.is_active ? "false" : "true"}
          />
          <button
            className="min-h-11 rounded-lg border px-4 text-sm font-medium hover:bg-muted disabled:opacity-60"
            disabled={isChangingActive}
            type="submit"
          >
            {isChangingActive
              ? "Saving…"
              : category.is_active
                ? "Deactivate"
                : "Activate"}
          </button>
        </form>
        <form
          action={deleteAction}
          onSubmit={(event) => {
            if (!window.confirm(`Delete the "${category.name}" category?`)) {
              event.preventDefault();
            }
          }}
        >
          <input type="hidden" name="category_id" value={category.id} />
          <button
            className="min-h-11 rounded-lg border px-4 text-sm font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isDeleting || totalItemCount > 0}
            title={
              totalItemCount > 0
                ? "Move or delete its items before deleting this category."
                : undefined
            }
            type="submit"
          >
            {isDeleting
              ? "Deleting…"
              : totalItemCount > 0
                ? `Delete (${totalItemCount} items)`
                : "Delete category"}
          </button>
        </form>
      </div>

      <div className="mt-3 space-y-2">
        <MenuActionMessage state={updateState} />
        <MenuActionMessage state={deleteState} />
        <MenuActionMessage state={activeState} />
        <MenuActionMessage state={moveState} />
        {totalItemCount > 0 && (
          <p className="text-sm text-muted-foreground">
            This category has {totalItemCount} {totalItemCount === 1 ? "item" : "items"}.
            Move or delete them before deleting the category.
          </p>
        )}
      </div>

      {isEditing && (
        <form action={updateAction} className="mt-4 space-y-4 rounded-xl bg-stone-50 p-4">
          <input type="hidden" name="category_id" value={category.id} />
          <label className="block text-sm font-medium" htmlFor={`${category.id}-name`}>
            Category name
            <input
              className={inputClassName}
              id={`${category.id}-name`}
              maxLength={100}
              name="name"
              required
              defaultValue={category.name}
            />
            {updateState.fieldErrors?.name?.[0] && (
              <span className="mt-1 block text-sm text-red-700">
                {updateState.fieldErrors.name[0]}
              </span>
            )}
          </label>
          <label className="block text-sm font-medium" htmlFor={`${category.id}-name-ne`}>
            Category name in Nepali <span className="font-normal text-muted-foreground">(optional)</span>
            <input
              className={inputClassName}
              id={`${category.id}-name-ne`}
              maxLength={100}
              name="name_ne"
              defaultValue={category.name_ne ?? ""}
            />
            {updateState.fieldErrors?.name_ne?.[0] && (
              <span className="mt-1 block text-sm text-red-700">
                {updateState.fieldErrors.name_ne[0]}
              </span>
            )}
          </label>
          <button
            className="min-h-12 rounded-lg bg-orange-800 px-5 font-semibold text-white hover:bg-orange-900 disabled:opacity-60"
            disabled={isUpdating}
            type="submit"
          >
            {isUpdating ? "Saving…" : "Save category"}
          </button>
        </form>
      )}

      <div className="mt-6 border-t pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-semibold">Menu items</h3>
          <button
            className="min-h-11 rounded-lg border px-4 text-sm font-medium hover:bg-muted"
            onClick={() => setIsAddingItem((adding) => !adding)}
            type="button"
          >
            {isAddingItem ? "Close form" : "Add item"}
          </button>
        </div>

        {isAddingItem && (
          <div className="mt-4">
            <MenuItemForm
              categories={categories}
              defaultCategoryId={category.id}
              onCancel={() => setIsAddingItem(false)}
            />
          </div>
        )}

        {items.length > 0 ? (
          <ul className="mt-4 space-y-3">
            {items.map((item) => (
              <MenuItemRow
                key={`${item.id}-${item.is_available}-${item.price}`}
                categories={categories}
                item={item}
                restaurantId={restaurantId}
              />
            ))}
          </ul>
        ) : (
          <p className="mt-3 rounded-lg bg-stone-50 p-4 text-sm text-muted-foreground">
            No items in this category yet.
          </p>
        )}
      </div>
    </section>
  );
}
