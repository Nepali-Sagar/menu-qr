"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, type FormEvent } from "react";
import {
  deleteMenuItem,
  setMenuItemAvailability,
  updateMenuItemPrice,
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
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [isAvailable, setIsAvailable] = useState(item.is_available);
  const [isSavingAvailability, setIsSavingAvailability] = useState(false);
  const [availabilityMessage, setAvailabilityMessage] = useState("");
  const [availabilityIsError, setAvailabilityIsError] = useState(false);
  const [currentPrice, setCurrentPrice] = useState(Number(item.price));
  const [priceDraft, setPriceDraft] = useState(String(item.price));
  const [isEditingPrice, setIsEditingPrice] = useState(false);
  const [isSavingPrice, setIsSavingPrice] = useState(false);
  const [priceMessage, setPriceMessage] = useState("");
  const [priceIsError, setPriceIsError] = useState(false);
  const [deleteState, deleteAction, isDeleting] = useActionState(
    deleteMenuItem,
    initialState,
  );

  async function toggleAvailability() {
    if (isSavingAvailability) {
      return;
    }

    const previousValue = isAvailable;
    const nextValue = !previousValue;
    setIsAvailable(nextValue);
    setIsSavingAvailability(true);
    setAvailabilityMessage("");
    setAvailabilityIsError(false);

    try {
      const result = await setMenuItemAvailability(item.id, nextValue);
      if (result.kind === "error") {
        setIsAvailable(previousValue);
        setAvailabilityMessage(result.message);
        setAvailabilityIsError(true);
        return;
      }

      setAvailabilityMessage(nextValue ? "Item marked available." : "Item marked sold out.");
      router.refresh();
    } catch (error) {
      setIsAvailable(previousValue);
      setAvailabilityMessage(
        error instanceof Error ? error.message : "Could not update item availability.",
      );
      setAvailabilityIsError(true);
    } finally {
      setIsSavingAvailability(false);
    }
  }

  async function savePrice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSavingPrice) {
      return;
    }

    setIsSavingPrice(true);
    setPriceMessage("");
    setPriceIsError(false);

    try {
      const result = await updateMenuItemPrice(item.id, priceDraft);
      if (result.kind === "error") {
        setPriceMessage(result.message);
        setPriceIsError(true);
        return;
      }

      setCurrentPrice(Number(priceDraft));
      setIsEditingPrice(false);
      setPriceMessage("Price updated.");
      router.refresh();
    } catch (error) {
      setPriceMessage(
        error instanceof Error ? error.message : "Could not update the item price.",
      );
      setPriceIsError(true);
    } finally {
      setIsSavingPrice(false);
    }
  }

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
                    isAvailable
                      ? "bg-green-100 text-green-800"
                      : "bg-stone-100 text-stone-700"
                  }`}
                >
                  {isAvailable ? "Available" : "Sold out"}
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
            {isEditingPrice ? (
              <form className="flex flex-wrap items-center gap-2" onSubmit={savePrice}>
                <label className="sr-only" htmlFor={`quick-price-${item.id}`}>
                  Price for {item.name}
                </label>
                <input
                  autoFocus
                  className="min-h-11 w-32 rounded-lg border border-input px-3 text-base tabular-nums"
                  id={`quick-price-${item.id}`}
                  inputMode="decimal"
                  max="99999999.99"
                  min="0"
                  onChange={(event) => setPriceDraft(event.currentTarget.value)}
                  required
                  step="0.01"
                  type="number"
                  value={priceDraft}
                />
                <button
                  className="min-h-11 rounded-lg bg-orange-800 px-4 text-sm font-semibold text-white hover:bg-orange-900 disabled:opacity-60"
                  disabled={isSavingPrice}
                  type="submit"
                >
                  {isSavingPrice ? "Saving…" : "Save"}
                </button>
                <button
                  className="min-h-11 rounded-lg border px-4 text-sm font-medium disabled:opacity-60"
                  disabled={isSavingPrice}
                  onClick={() => {
                    setPriceDraft(String(currentPrice));
                    setIsEditingPrice(false);
                    setPriceMessage("");
                    setPriceIsError(false);
                  }}
                  type="button"
                >
                  Cancel
                </button>
                {priceMessage && (
                  <p
                    aria-live="polite"
                    className={`w-full text-sm ${priceIsError ? "text-red-700" : "text-green-700"}`}
                    role={priceIsError ? "alert" : "status"}
                  >
                    {priceMessage}
                  </p>
                )}
              </form>
            ) : (
              <button
                aria-label={`Edit price for ${item.name}`}
                className="min-h-11 shrink-0 rounded-lg px-3 text-right font-semibold tabular-nums hover:bg-stone-100"
                onClick={() => {
                  setPriceDraft(String(currentPrice));
                  setIsEditingPrice(true);
                  setPriceMessage("");
                  setPriceIsError(false);
                }}
                type="button"
              >
                Rs. {currentPrice.toLocaleString("en-NP", { minimumFractionDigits: 2 })}
              </button>
            )}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              aria-busy={isSavingAvailability}
              aria-checked={isAvailable}
              aria-label={`Mark ${item.name} as ${isAvailable ? "sold out" : "available"}`}
              className={`min-h-12 min-w-36 rounded-full border px-5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                isAvailable
                  ? "border-green-300 bg-green-50 text-green-800 hover:bg-green-100"
                  : "border-orange-300 bg-orange-50 text-orange-900 hover:bg-orange-100"
              }`}
              disabled={isSavingAvailability}
              onClick={toggleAvailability}
              role="switch"
              type="button"
            >
              {isSavingAvailability
                ? "Saving…"
                : isAvailable
                  ? "Available"
                  : "Sold out"}
            </button>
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
          {availabilityMessage && (
            <p
              aria-live="polite"
              className={`mt-2 text-sm ${availabilityIsError ? "text-red-700" : "text-green-700"}`}
              role={availabilityIsError ? "alert" : "status"}
            >
              {availabilityMessage}
            </p>
          )}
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
