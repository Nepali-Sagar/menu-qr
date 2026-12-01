import { DM_Sans, Fraunces } from "next/font/google";

const fraunces = Fraunces({
  weight: ["400", "500", "600", "700"],
  variable: "--font-warm-heading",
  subsets: ["latin"],
  display: "swap",
});

const dmSans = DM_Sans({
  weight: ["400", "500", "600", "700"],
  variable: "--font-warm-body",
  subsets: ["latin"],
  display: "swap",
});

export const printFontClassName = `${fraunces.variable} ${dmSans.variable}`;
