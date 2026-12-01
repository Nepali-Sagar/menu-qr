import { Archivo_Black, Nunito } from "next/font/google";

const archivoBlack = Archivo_Black({
  weight: "400",
  variable: "--font-bold-heading",
  subsets: ["latin"],
  display: "swap",
});

const nunito = Nunito({
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-bold-body",
  subsets: ["latin"],
  display: "swap",
});

export const printFontClassName = `${archivoBlack.variable} ${nunito.variable}`;
