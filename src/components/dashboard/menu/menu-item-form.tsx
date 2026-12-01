"use client";

import { useActionState } from "react";
import {
  createMenuItem,
  updateMenuItem,
  type MenuActionState,
} from "@/app/dashboard/menu/actions";
import { MenuActionMessage } from "@/components/dashboard/menu/action-message";

export type MenuCategoryOption = {
  id: string;
  name: string;
};

export type MenuItemRecord = {
  id: string;
  category_id: string;
  name: string;
  name_ne: string | null;
  description: string | null;
  description_ne: string | null;
  price: number | string;
  image_url: string | null;
  is_available: boolean;
};

const initialState: MenuActionState = { kind: "idle", message: "" };

const inputClassName =
  "mt-2 min-h-12 w-full rounded-lg border border-input bg-white px-3 text-base shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring";
const labelClassName = "block text-sm font-medium";

export function MenuItemForm({
  categories,
  defaultCategoryId,
  item,
  onCancel,
}: {
  categories: MenuCategoryOption[];
  defaultCategoryId: string;
  item?: MenuItemRecord;
  onCancel?: () => void;
}) {
  const action = item ? updateMenuItem : createMenuItem;
  const [state, formAction, isPending] = useActionState(action, initialState);

  function fieldError(name: string) {
    return state.fieldErrors?.[name]?.[0];
  }

  return (
    <form action={formAction} className="space-y-4 rounded-xl border bg-stone-50 p-4">
      {item && <input type="hidden" name="item_id" value={item.id} />}
      <MenuActionMessage state={state} />

      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelClassName} htmlFor={`${item?.id ?? defaultCategoryId}-item-name`}>
          Item name
          <input
            className={inputClassName}
            id={`${item?.id ?? defaultCategoryId}-item-name`}
            maxLength={120}
            name="name"
            defaultValue={item?.name ?? ""}
            required
          />
          {fieldError("name") && (
            <span className="mt-1 block text-sm text-red-700">{fieldError("name")}</span>
          )}
        </label>

        <label className={labelClassName} htmlFor={`${item?.id ?? defaultCategoryId}-item-name-ne`}>
          Item name in Nepali <span className="font-normal text-muted-foreground">(optional)</span>
          <input
            className={inputClassName}
            id={`${item?.id ?? defaultCategoryId}-item-name-ne`}
            maxLength={120}
            name="name_ne"
            defaultValue={item?.name_ne ?? ""}
          />
          {fieldError("name_ne") && (
            <span className="mt-1 block text-sm text-red-700">{fieldError("name_ne")}</span>
          )}
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelClassName} htmlFor={`${item?.id ?? defaultCategoryId}-description`}>
          Description <span className="font-normal text-muted-foreground">(optional)</span>
          <textarea
            className={`${inputClassName} min-h-24 py-3`}
            id={`${item?.id ?? defaultCategoryId}-description`}
            maxLength={500}
            name="description"
            defaultValue={item?.description ?? ""}
            rows={3}
          />
          {fieldError("description") && (
            <span className="mt-1 block text-sm text-red-700">{fieldError("description")}</span>
          )}
        </label>

        <label className={labelClassName} htmlFor={`${item?.id ?? defaultCategoryId}-description-ne`}>
          Description in Nepali <span className="font-normal text-muted-foreground">(optional)</span>
          <textarea
            className={`${inputClassName} min-h-24 py-3`}
            id={`${item?.id ?? defaultCategoryId}-description-ne`}
            maxLength={500}
            name="description_ne"
            defaultValue={item?.description_ne ?? ""}
            rows={3}
          />
          {fieldError("description_ne") && (
            <span className="mt-1 block text-sm text-red-700">{fieldError("description_ne")}</span>
          )}
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelClassName} htmlFor={`${item?.id ?? defaultCategoryId}-price`}>
          Price (NPR)
          <input
            className={inputClassName}
            id={`${item?.id ?? defaultCategoryId}-price`}
            inputMode="decimal"
            min="0"
            name="price"
            placeholder="250"
            required
            step="0.01"
            type="number"
            defaultValue={item ? String(item.price) : ""}
          />
          {fieldError("price") && (
            <span className="mt-1 block text-sm text-red-700">{fieldError("price")}</span>
          )}
        </label>

        <label className={labelClassName} htmlFor={`${item?.id ?? defaultCategoryId}-category`}>
          Category
          <select
            className={inputClassName}
            id={`${item?.id ?? defaultCategoryId}-category`}
            name="category_id"
            defaultValue={item?.category_id ?? defaultCategoryId}
            required
          >
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          {fieldError("category_id") && (
            <span className="mt-1 block text-sm text-red-700">{fieldError("category_id")}</span>
          )}
        </label>
      </div>

      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
        <input
          className="size-5 accent-orange-800"
          type="checkbox"
          name="is_available"
          defaultChecked={item?.is_available ?? true}
        />
        Available on the menu
      </label>

      <div className="flex flex-wrap gap-3">
        <button
          className="min-h-12 rounded-lg bg-orange-800 px-5 font-semibold text-white hover:bg-orange-900 disabled:opacity-60"
          disabled={isPending}
          type="submit"
        >
          {isPending ? "Saving…" : item ? "Save item" : "Add item"}
        </button>
        {onCancel && (
          <button
            className="min-h-12 rounded-lg border px-5 font-medium hover:bg-white"
            onClick={onCancel}
            type="button"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
