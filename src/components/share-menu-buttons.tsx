"use client";

import { useEffect, useState } from "react";

type ShareMenuButtonsProps = {
  title: string;
  useCurrentPageUrl?: boolean;
  url: string;
  variant?: "warm" | "bold" | "dashboard";
};

export function ShareMenuButtons({
  title,
  useCurrentPageUrl = false,
  url,
  variant = "dashboard",
}: ShareMenuButtonsProps) {
  const [status, setStatus] = useState("");
  const [currentUrl, setCurrentUrl] = useState(url);
  const shareUrl = useCurrentPageUrl ? currentUrl : url;
  const primaryClasses =
    variant === "warm"
      ? "bg-[#B84A30] text-white hover:brightness-95"
      : variant === "bold"
        ? "bg-[#141414] text-white hover:bg-[#303030]"
        : "bg-orange-800 text-white hover:bg-orange-900";
  const secondaryClasses =
    variant === "warm"
      ? "border-[#B84A30] text-[#3B2A20] hover:bg-[#F0E2CC]"
      : variant === "bold"
        ? "border-black text-[#141414] hover:bg-[#FFD23F]"
        : "border-border text-foreground hover:bg-muted";

  useEffect(() => {
    if (!useCurrentPageUrl) {
      return;
    }

    const updateUrl = () => {
      const currentPageUrl = new URL(window.location.href);
      currentPageUrl.hash = "";
      setCurrentUrl(currentPageUrl.toString());
    };
    updateUrl();
    window.addEventListener("menu-language-change", updateUrl);
    return () => window.removeEventListener("menu-language-change", updateUrl);
  }, [useCurrentPageUrl]);

  async function copyMenuLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setStatus("Menu link copied.");
    } catch {
      setStatus("Could not copy the link. Copy the address shown on this page instead.");
    }
  }

  async function shareMenu() {
    if (!navigator.share) {
      await copyMenuLink();
      return;
    }

    try {
      await navigator.share({
        title: `${title} menu`,
        text: `View the menu for ${title}.`,
        url: shareUrl,
      });
      setStatus("Menu shared.");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      setStatus("Could not open the share sheet. Choose another sharing option.");
    }
  }

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `${title} menu: ${shareUrl}`,
  )}`;
  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
  const buttonClass =
    "inline-flex min-h-11 items-center justify-center rounded-lg border px-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-800";

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <button
          className={`inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-800 ${primaryClasses}`}
          lang="en"
          onClick={shareMenu}
          type="button"
        >
          Share menu
        </button>
        <button
          className={`${buttonClass} ${secondaryClasses}`}
          lang="en"
          onClick={copyMenuLink}
          type="button"
        >
          Copy link
        </button>
        <a
          className={`${buttonClass} ${secondaryClasses}`}
          href={whatsappUrl}
          lang="en"
          rel="noreferrer"
          target="_blank"
        >
          WhatsApp
        </a>
        <a
          className={`${buttonClass} ${secondaryClasses}`}
          href={facebookUrl}
          lang="en"
          rel="noreferrer"
          target="_blank"
        >
          Facebook
        </a>
      </div>
      <p aria-live="polite" className="min-h-5 text-sm text-muted-foreground" lang="en">
        {status}
      </p>
    </div>
  );
}
