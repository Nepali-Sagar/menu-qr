import { Noto_Sans_Devanagari } from "next/font/google";

export const devanagariFont = Noto_Sans_Devanagari({
  weight: ["400", "500", "600", "700"],
  variable: "--font-menu-devanagari",
  subsets: ["devanagari"],
  display: "swap",
  preload: false,
});
