"use client";

import { useActionState, useState } from "react";
import {
  deleteMenuItem,
  type MenuActionState,
} from "@/app/dashboard/menu/actions";
import { MenuActionMessage } from "@/components/dashboard/menu/action-message";
import {
  MenuItemForm,
  type MenuCategoryOption,
  type MenuItemRecord,
} from "@/components/dashboard/menu/menu-item-form";
import { ImageUpload } from "@/components/dashboard/image-upload";

const initialState: MenuActionState = { kind: "idle", message: "" };

export function MenuItemRow({
  item,
  categories,
  restaurantId,
}: {
  item: MenuItemRecord;
  categories: MenuCategoryOption[];
  restaurantId: string;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [deleteState, deleteAction, isDeleting] = useActionState(
    deleteMenuItem,
    initialState,
  );

  return (
    <li className="rounded-xl border bg-white p-4">
      {!isEditing ? (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="font-semibold">{item.name}</h4>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    item.is_available
                      ? "bg-green-100 text-green-800"
                      : "bg-stone-100 text-stone-700"
                  }`}
                >
                  {item.is_available ? "Available" : "Unavailable"}
                </span>
              </div>
              {item.name_ne && (
                <p className="mt-1 text-sm text-muted-foreground">{item.name_ne}</p>
              )}
              {item.description && (
                <p className="mt-2 text-sm text-muted-foreground">{item.description}</p>
              )}
              {item.description_ne && (
                <p className="mt-1 text-sm text-muted-foreground">{item.description_ne}</p>
              )}
            </div>
            <p className="shrink-0 font-semibold tabular-nums">
              Rs. {Number(item.price).toLocaleString("en-NP", { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              className="min-h-11 rounded-lg border px-4 text-sm font-medium hover:bg-muted"
              onClick={() => setIsEditing(true)}
              type="button"
            >
              Edit item
            </button>
            <form
              action={deleteAction}
              onSubmit={(event) => {
                if (!window.confirm(`Delete "${item.name}"? This cannot be undone.`)) {
                  event.preventDefault();
                }
              }}
            >
              <input type="hidden" name="item_id" value={item.id} />
              <button
                className="min-h-11 rounded-lg px-4 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
                disabled={isDeleting}
                type="submit"
              >
                {isDeleting ? "Deleting…" : "Delete item"}
              </button>
            </form>
          </div>
          <MenuActionMessage state={deleteState} />
          <div className="mt-4">
            <ImageUpload
              currentUrl={item.image_url}
              itemId={item.id}
              kind="item"
              restaurantId={restaurantId}
            />
          </div>
        </>
      ) : (
        <MenuItemForm
          categories={categories}
          defaultCategoryId={item.category_id}
          item={item}
          onCancel={() => setIsEditing(false)}
        />
      )}
    </li>
  );
}
