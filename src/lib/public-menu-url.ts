import { siteUrl } from "./config";
import type { MenuLanguage } from "@/app/menu/[slug]/types";

export function getPublicMenuUrl(slug: string, language?: MenuLanguage) {
  const url = `${siteUrl.trim().replace(/\/+$/, "")}/menu/${encodeURIComponent(slug)}`;
  return language === "ne" ? `${url}?lang=ne` : url;
}
