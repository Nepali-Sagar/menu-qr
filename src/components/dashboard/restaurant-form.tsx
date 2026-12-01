"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import {
  checkRestaurantSlug,
  saveRestaurantProfile,
  type RestaurantFormState,
} from "@/app/dashboard/restaurant/actions";

export type RestaurantProfile = {
  id: string;
  name: string | null;
  name_ne: string | null;
  slug: string | null;
  description: string | null;
  description_ne: string | null;
  logo_url: string | null;
  cover_url: string | null;
  address: string | null;
  phone: string | null;
  opening_hours: string | null;
  theme: "warm-cafe" | "bold-street";
  is_published: boolean;
  first_published_at: string | null;
};

const initialState: RestaurantFormState = { kind: "idle", message: "" };

const inputClassName =
  "mt-2 min-h-12 w-full rounded-lg border border-input bg-white px-3 text-base shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring";
const labelClassName = "block text-sm font-medium";

function suggestSlug(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

function normalizeSlug(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export function RestaurantForm({ restaurant }: { restaurant: RestaurantProfile | null }) {
  const [state, formAction, isPending] = useActionState(
    saveRestaurantProfile,
    initialState,
  );
  const [name, setName] = useState(restaurant?.name ?? "");
  const [slug, setSlug] = useState(restaurant?.slug ?? "");
  const [slugCheck, setSlugCheck] = useState<{
    slug: string;
    status: "idle" | "checking" | "available" | "taken" | "invalid" | "error";
  }>({ slug: "", status: "idle" });
  const hasEditedSlug = useRef(Boolean(restaurant?.slug));
  const formRef = useRef<HTMLFormElement>(null);
  const slugLocked = Boolean(restaurant?.first_published_at);
  const slugIsValid = /^[a-z0-9-]{3,40}$/.test(slug);
  const slugStatus = slugIsValid
    ? slugCheck.slug === slug
      ? slugCheck.status
      : "checking"
    : "invalid";

  useEffect(() => {
    if (!slugIsValid) {
      return;
    }

    let active = true;
    const timer = window.setTimeout(async () => {
      setSlugCheck({ slug, status: "checking" });
      try {
        const result = await checkRestaurantSlug(slug);
        if (active) {
          setSlugCheck({ slug, status: result.status });
        }
      } catch {
        if (active) {
          setSlugCheck({ slug, status: "error" });
        }
      }
    }, 350);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [slug, slugIsValid]);

  useEffect(() => {
    if (state.kind === "notice") {
      const publishCheckbox = formRef.current?.elements.namedItem("is_published");
      if (publishCheckbox instanceof HTMLInputElement) {
        publishCheckbox.checked = false;
      }
    }
  }, [state.kind]);

  function getFieldError(fieldName: string) {
    return state.fieldErrors?.[fieldName]?.[0];
  }

  const slugStatusText: Record<typeof slugStatus, string> = {
    idle: "",
    checking: "Checking address…",
    available: "This address is available.",
    taken: "This address is already in use.",
    invalid: "Use 3–40 lowercase letters, numbers, or hyphens.",
    error:
      "Could not check the address. Confirm the latest database migration is applied, then try again.",
  };

  return (
    <form action={formAction} className="space-y-7" ref={formRef}>
      {state.message && (
        <p
          aria-live="polite"
          className={`rounded-lg p-4 text-sm leading-6 ${
            state.kind === "error"
              ? "bg-red-50 text-red-800"
              : state.kind === "notice"
                ? "bg-amber-50 text-amber-900"
                : "bg-green-50 text-green-800"
          }`}
          role={state.kind === "error" ? "alert" : "status"}
        >
          {state.message}
        </p>
      )}

      <section className="space-y-5 rounded-2xl border bg-white p-5 sm:p-6">
        <div>
          <h2 className="text-lg font-semibold">Restaurant details</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            These details help customers recognize your menu.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className={labelClassName} htmlFor="restaurant-name">
            Restaurant name
            <input
              autoComplete="organization"
              className={inputClassName}
              id="restaurant-name"
              maxLength={120}
              name="name"
              onChange={(event) => {
                const nextName = event.target.value;
                setName(nextName);
                if (!hasEditedSlug.current && !slugLocked) {
                  setSlug(suggestSlug(nextName));
                }
              }}
              required
              value={name}
            />
            {getFieldError("name") && (
              <span className="mt-1 block text-sm text-red-700">{getFieldError("name")}</span>
            )}
          </label>

          <label className={labelClassName} htmlFor="restaurant-name-ne">
            Restaurant name in Nepali <span className="font-normal text-muted-foreground">(optional)</span>
            <input
              className={inputClassName}
              id="restaurant-name-ne"
              maxLength={120}
              name="name_ne"
              defaultValue={restaurant?.name_ne ?? ""}
            />
            {getFieldError("name_ne") && (
              <span className="mt-1 block text-sm text-red-700">{getFieldError("name_ne")}</span>
            )}
          </label>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className={labelClassName} htmlFor="description">
            Description <span className="font-normal text-muted-foreground">(optional)</span>
            <textarea
              className={`${inputClassName} min-h-24 py-3`}
              id="description"
              maxLength={500}
              name="description"
              defaultValue={restaurant?.description ?? ""}
              rows={3}
            />
            {getFieldError("description") && (
              <span className="mt-1 block text-sm text-red-700">{getFieldError("description")}</span>
            )}
          </label>

          <label className={labelClassName} htmlFor="description-ne">
            Description in Nepali <span className="font-normal text-muted-foreground">(optional)</span>
            <textarea
              className={`${inputClassName} min-h-24 py-3`}
              id="description-ne"
              maxLength={500}
              name="description_ne"
              defaultValue={restaurant?.description_ne ?? ""}
              rows={3}
            />
            {getFieldError("description_ne") && (
              <span className="mt-1 block text-sm text-red-700">{getFieldError("description_ne")}</span>
            )}
          </label>
        </div>

        <label className={labelClassName} htmlFor="address">
          Address <span className="font-normal text-muted-foreground">(optional)</span>
          <input
            autoComplete="street-address"
            className={inputClassName}
            id="address"
            maxLength={250}
            name="address"
            defaultValue={restaurant?.address ?? ""}
          />
          {getFieldError("address") && (
            <span className="mt-1 block text-sm text-red-700">{getFieldError("address")}</span>
          )}
        </label>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className={labelClassName} htmlFor="phone">
            Phone <span className="font-normal text-muted-foreground">(optional)</span>
            <input
              autoComplete="tel"
              className={inputClassName}
              id="phone"
              maxLength={40}
              name="phone"
              type="tel"
              defaultValue={restaurant?.phone ?? ""}
            />
            {getFieldError("phone") && (
              <span className="mt-1 block text-sm text-red-700">{getFieldError("phone")}</span>
            )}
          </label>

          <label className={labelClassName} htmlFor="opening-hours">
            Opening hours <span className="font-normal text-muted-foreground">(optional)</span>
            <input
              className={inputClassName}
              id="opening-hours"
              maxLength={500}
              name="opening_hours"
              placeholder="Daily, 9 am–8 pm"
              defaultValue={restaurant?.opening_hours ?? ""}
            />
            {getFieldError("opening_hours") && (
              <span className="mt-1 block text-sm text-red-700">{getFieldError("opening_hours")}</span>
            )}
          </label>
        </div>
      </section>

      <section className="space-y-5 rounded-2xl border bg-white p-5 sm:p-6">
        <div>
          <h2 className="text-lg font-semibold">Your menu address</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            This will be the permanent link customers and printed QR codes use.
          </p>
        </div>
        <label className={labelClassName} htmlFor="restaurant-slug">
          Menu address
          <div className="mt-2 flex min-h-12 overflow-hidden rounded-lg border bg-white focus-within:ring-2 focus-within:ring-ring">
            <span className="flex items-center border-r bg-stone-50 px-3 text-sm text-muted-foreground">
              /menu/
            </span>
            <input
              aria-describedby="slug-help slug-status"
              aria-invalid={Boolean(getFieldError("slug")) || slugStatus === "taken"}
              className="min-w-0 flex-1 bg-transparent px-3 text-base outline-none"
              id="restaurant-slug"
              maxLength={40}
              name="slug"
              onChange={(event) => {
                hasEditedSlug.current = true;
                setSlug(normalizeSlug(event.target.value));
              }}
              readOnly={slugLocked}
              required
              value={slug}
            />
          </div>
          <span className="mt-2 block text-sm text-muted-foreground" id="slug-help">
            Lowercase letters, numbers, and hyphens only.
          </span>
          <span
            className={`mt-1 block text-sm ${
              slugStatus === "taken" || slugStatus === "invalid" || slugStatus === "error"
                ? "text-red-700"
                : slugStatus === "available"
                  ? "text-green-700"
                  : "text-muted-foreground"
            }`}
            id="slug-status"
            aria-live="polite"
          >
            {slugLocked
              ? "This address is locked because your menu has been published."
              : slugStatusText[slugStatus]}
          </span>
          {slugLocked && (
            <span className="mt-2 block rounded-lg bg-amber-50 p-3 text-sm leading-5 text-amber-900">
              Printed QR codes depend on this address. It cannot be changed after first publishing.
            </span>
          )}
          {getFieldError("slug") && (
            <span className="mt-1 block text-sm text-red-700">{getFieldError("slug")}</span>
          )}
        </label>
      </section>

      <section className="space-y-5 rounded-2xl border bg-white p-5 sm:p-6">
        <div>
          <h2 className="text-lg font-semibold">Menu style</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Choose the look customers will see. You can change this later.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="cursor-pointer">
            <input
              className="peer sr-only"
              type="radio"
              name="theme"
              value="warm-cafe"
              defaultChecked={(restaurant?.theme ?? "warm-cafe") === "warm-cafe"}
            />
            <span className="block rounded-xl border-2 border-stone-200 p-3 transition peer-checked:border-orange-800 peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
              <span className="block rounded-lg bg-[#fbf3e6] p-3 text-[#3b2a20]">
                <span className="block font-serif text-base font-semibold">Warm Café</span>
                <span className="mt-2 block rounded-md bg-[#fffaf1] p-2 text-sm text-[#3b2a20]">
                  Coffee · Rs. 250
                </span>
              </span>
              <span className="mt-2 block text-sm font-medium">Warm Café</span>
            </span>
          </label>
          <label className="cursor-pointer">
            <input
              className="peer sr-only"
              type="radio"
              name="theme"
              value="bold-street"
              defaultChecked={restaurant?.theme === "bold-street"}
            />
            <span className="block rounded-xl border-2 border-stone-200 p-3 transition peer-checked:border-orange-800 peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
              <span className="block rounded-lg border-b-4 border-black bg-[#ffd23f] p-3 text-[#141414]">
                <span className="block font-black uppercase">Bold Street</span>
                <span className="mt-2 block rounded-md border-2 border-black bg-white p-2 text-sm">
                  MOMO · Rs. 180
                </span>
              </span>
              <span className="mt-2 block text-sm font-medium">Bold Street Food</span>
            </span>
          </label>
        </div>
        {getFieldError("theme") && (
          <p className="text-sm text-red-700">{getFieldError("theme")}</p>
        )}
      </section>

      <section className="rounded-2xl border bg-white p-5 sm:p-6">
        <label className="flex min-h-12 cursor-pointer items-center gap-3">
          <input
            className="size-5 accent-orange-800"
            type="checkbox"
            name="is_published"
            defaultChecked={restaurant?.is_published ?? false}
          />
          <span>
            <span className="block font-medium">Publish my menu</span>
            <span className="mt-1 block text-sm text-muted-foreground">
              Publishing requires a restaurant name, menu address, and at least one available item.
            </span>
          </span>
        </label>
      </section>

      <button
        className="min-h-12 w-full rounded-lg bg-orange-800 px-5 font-semibold text-white transition hover:bg-orange-900 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        disabled={isPending}
        type="submit"
      >
        {isPending ? "Saving…" : "Save restaurant details"}
      </button>
    </form>
  );
}
