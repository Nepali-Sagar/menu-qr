"use client";

import { useState } from "react";
import type { MenuLanguage } from "./types";

export function MenuLanguageToggle({
  initialLanguage,
  variant,
}: {
  initialLanguage: MenuLanguage;
  variant: "warm" | "bold";
}) {
  const [language, setLanguageState] = useState(initialLanguage);
  const activeClasses =
    variant === "warm" ? "bg-[#B84A30] text-white" : "bg-[#141414] text-white";
  const inactiveClasses =
    variant === "warm"
      ? "text-[#3B2A20] hover:bg-[#F0E2CC]"
      : "text-[#141414] hover:bg-white";

  function setLanguage(nextLanguage: MenuLanguage) {
    setLanguageState(nextLanguage);

    const menu = document.getElementById("public-menu");
    if (!menu) {
      throw new Error("The public menu language target was not found.");
    }
    menu.dataset.menuLanguage = nextLanguage;

    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `menuqr-language=${nextLanguage}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;

    const url = new URL(window.location.href);
    if (nextLanguage === "ne") {
      url.searchParams.set("lang", "ne");
    } else {
      url.searchParams.delete("lang");
    }
    window.history.replaceState(
      window.history.state,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
    window.dispatchEvent(new Event("menu-language-change"));
  }

  const buttonClass =
    "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg px-3 text-sm font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black";

  return (
    <div
      aria-label="Menu language"
      className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-black/20 bg-white/70 p-1"
      role="group"
    >
      <button
        aria-pressed={language === "en"}
        className={`${buttonClass} ${
          language === "en" ? activeClasses : inactiveClasses
        }`}
        lang="en"
        onClick={() => setLanguage("en")}
        type="button"
      >
        EN
      </button>
      <span aria-hidden="true" className="text-sm text-[#3B2A20]">
        |
      </span>
      <button
        aria-pressed={language === "ne"}
        className={`menu-devanagari ${buttonClass} ${
          language === "ne" ? activeClasses : inactiveClasses
        }`}
        lang="ne"
        onClick={() => setLanguage("ne")}
        type="button"
      >
        नेपाली
      </button>
    </div>
  );
}
