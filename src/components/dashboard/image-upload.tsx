"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { saveImageReference } from "@/app/dashboard/images/actions";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type ImageKind = "logo" | "cover" | "item";
type UploadStage = "idle" | "compressing" | "uploading";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const IMAGE_SETTINGS: Record<
  ImageKind,
  { label: string; maxWidth: number; height: number }
> = {
  logo: { label: "Restaurant logo", maxWidth: 400, height: 112 },
  cover: { label: "Cover image", maxWidth: 1280, height: 112 },
  item: { label: "Item photo (optional)", maxWidth: 800, height: 88 },
};

async function compressToWebp(file: File, maxWidth: number) {
  const sourceUrl = URL.createObjectURL(file);

  try {
    const image = new window.Image();
    image.src = sourceUrl;
    await image.decode();

    if (!image.naturalWidth || !image.naturalHeight) {
      throw new Error("This image could not be decoded. Choose a different image.");
    }
    if (image.naturalWidth * image.naturalHeight > 40_000_000) {
      throw new Error("This image has too many pixels for a mobile browser. Choose a smaller image.");
    }

    const scale = Math.min(1, maxWidth / image.naturalWidth);
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Your browser could not prepare this image.");
    }

    context.drawImage(image, 0, 0, width, height);
    const webp = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.8),
    );

    if (!webp || webp.type !== "image/webp") {
      throw new Error("This browser could not convert the image to WebP.");
    }

    return webp;
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}

function getStoragePath(kind: ImageKind, restaurantId: string, itemId?: string) {
  if (kind === "item") {
    if (!itemId) {
      throw new Error("Save the menu item before uploading its photo.");
    }
    return `${restaurantId}/items/${itemId}.webp`;
  }
  return `${restaurantId}/${kind}.webp`;
}

export function ImageUpload({
  kind,
  restaurantId,
  currentUrl,
  itemId,
}: {
  kind: ImageKind;
  restaurantId: string;
  currentUrl: string | null;
  itemId?: string;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState(currentUrl);
  const [stage, setStage] = useState<UploadStage>("idle");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const settings = IMAGE_SETTINGS[kind];

  useEffect(() => {
    if (!previewUrl?.startsWith("blob:")) {
      return;
    }
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function chooseFile(selected: File | undefined) {
    setMessage("");
    setIsError(false);
    if (!selected) {
      setFile(null);
      setPreviewUrl(currentUrl);
      return;
    }
    if (!selected.type.startsWith("image/")) {
      setFile(null);
      setPreviewUrl(currentUrl);
      setIsError(true);
      setMessage("Choose an image file.");
      return;
    }
    if (selected.size > MAX_FILE_SIZE) {
      setFile(null);
      setPreviewUrl(currentUrl);
      setIsError(true);
      setMessage("Choose an image up to 5 MB.");
      return;
    }

    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
  }

  async function uploadImage() {
    if (!file) {
      setIsError(true);
      setMessage("Choose an image before uploading.");
      return;
    }

    setMessage("");
    setIsError(false);

    try {
      setStage("compressing");
      const compressed = await compressToWebp(file, settings.maxWidth);
      if (compressed.size > MAX_FILE_SIZE) {
        throw new Error("The compressed image is still larger than 5 MB.");
      }

      setStage("uploading");
      const supabase = createSupabaseBrowserClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError?.name === "AuthSessionMissingError") {
        throw new Error("Your browser session is missing. Sign out and sign in again.");
      }
      if (authError) {
        throw new Error(`Could not verify your browser session: ${authError.message}`);
      }
      if (!user) {
        throw new Error("Your browser session is missing. Sign out and sign in again.");
      }

      const { data: ownedRestaurant, error: restaurantError } = await supabase
        .from("restaurants")
        .select("id")
        .eq("id", restaurantId)
        .eq("owner_id", user.id)
        .maybeSingle();

      if (restaurantError) {
        throw new Error(`Could not verify restaurant ownership: ${restaurantError.message}`);
      }
      if (!ownedRestaurant) {
        throw new Error(
          "This browser account cannot access this restaurant in the current Supabase project. Sign out and back in, then verify the app's Supabase project configuration.",
        );
      }

      const path = getStoragePath(kind, restaurantId, itemId);
      const { error: uploadError } = await supabase.storage
        .from("restaurant-images")
        .upload(path, compressed, {
          cacheControl: "3600",
          contentType: "image/webp",
          upsert: true,
        });

      if (uploadError) {
        throw new Error(`Image upload failed: ${uploadError.message}`);
      }

      const saved = await saveImageReference(kind, itemId);
      if (!saved.success) {
        throw new Error(saved.message);
      }

      setPreviewUrl(saved.publicUrl);
      setFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setMessage(`${settings.label} uploaded.`);
      router.refresh();
    } catch (error) {
      setIsError(true);
      setMessage(
        error instanceof Error
          ? error.message
          : `Could not upload the ${settings.label.toLowerCase()}.`,
      );
    } finally {
      setStage("idle");
    }
  }

  return (
    <section className="rounded-xl border bg-white p-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div
          className="relative flex h-24 w-full items-center justify-center overflow-hidden rounded-lg bg-stone-100 sm:w-40"
          style={{ minHeight: settings.height }}
        >
          {previewUrl ? (
            <Image
              alt={settings.label}
              className="object-cover"
              fill
              sizes="(max-width: 640px) 100vw, 160px"
              src={previewUrl}
              unoptimized
            />
          ) : (
            <span className="px-3 text-center text-sm text-muted-foreground">
              No {kind === "item" ? "photo" : "image"} yet
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-medium">{settings.label}</h3>
          <p className="mt-1 text-sm leading-5 text-muted-foreground">
            Image only, up to 5 MB. It will be resized and converted to WebP before upload.
          </p>
          <input
            accept="image/*"
            className="mt-3 block min-h-11 w-full text-sm file:mr-3 file:min-h-11 file:rounded-lg file:border-0 file:bg-stone-100 file:px-4 file:font-medium hover:file:bg-stone-200"
            onChange={(event) => chooseFile(event.currentTarget.files?.[0])}
            ref={fileInputRef}
            type="file"
          />
          {file && (
            <p className="mt-1 break-all text-xs text-muted-foreground">
              Selected: {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
            </p>
          )}
          <button
            className="mt-3 min-h-11 rounded-lg bg-orange-800 px-4 text-sm font-semibold text-white hover:bg-orange-900 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!file || stage !== "idle"}
            onClick={uploadImage}
            type="button"
          >
            {stage === "compressing"
              ? "Preparing image…"
              : stage === "uploading"
                ? "Uploading…"
                : currentUrl
                  ? "Replace image"
                  : "Upload image"}
          </button>
        </div>
      </div>

      {stage !== "idle" && (
        <div className="mt-4">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {stage === "compressing" ? "Resizing and converting to WebP…" : "Uploading image…"}
          </p>
          <progress
            aria-label={stage === "compressing" ? "Preparing image" : "Uploading image"}
            className="mt-2 h-2 w-full accent-orange-800"
          />
        </div>
      )}
      {message && (
        <p
          aria-live="polite"
          className={`mt-3 rounded-lg p-3 text-sm leading-5 ${
            isError ? "bg-red-50 text-red-800" : "bg-green-50 text-green-800"
          }`}
          role={isError ? "alert" : "status"}
        >
          {message}
        </p>
      )}
    </section>
  );
}
