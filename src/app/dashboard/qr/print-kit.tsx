import Image from "next/image";
import { devanagariFont } from "@/app/menu/[slug]/language-font";
import type { RestaurantTheme } from "@/app/menu/[slug]/types";

type QrPrintKitProps = {
  address: string;
  fontClassName: string;
  qrImage: string;
  restaurantName: string;
  restaurantNameNepali: string | null;
  theme: RestaurantTheme;
};

export function QrPrintKit({
  address,
  fontClassName,
  qrImage,
  restaurantName,
  restaurantNameNepali,
  theme,
}: QrPrintKitProps) {
  const themeClassName =
    theme === "warm-cafe" ? "menu-theme-warm" : "menu-theme-bold";
  const headingClassName =
    theme === "warm-cafe" ? "font-semibold" : "menu-heading";

  return (
    <div
      className={`qr-print-kit ${fontClassName} ${devanagariFont.variable} ${themeClassName}`}
    >
      <section className="qr-print-page qr-print-page--tent">
        <h1 className={`menu-heading qr-print-name ${headingClassName}`} lang="en">
          {restaurantName}
        </h1>
        {restaurantNameNepali && (
          <p className="menu-devanagari qr-print-name-nepali" lang="ne">
            {restaurantNameNepali}
          </p>
        )}
        <p className="qr-print-instruction" lang="en">
          Scan to view our menu
        </p>
        <p className="menu-devanagari qr-print-instruction-nepali" lang="ne">
          मेनु हेर्न स्क्यान गर्नुहोस्
        </p>
        <Image
          alt="QR code for the restaurant menu"
          className="qr-print-image"
          height={1200}
          lang="en"
          src={qrImage}
          unoptimized
          width={1200}
        />
        <p className="qr-print-address" lang="en">
          {address}
        </p>
      </section>

      <section className="qr-print-page qr-print-page--sticker">
        <h2 className={`menu-heading qr-print-name ${headingClassName}`} lang="en">
          {restaurantName}
        </h2>
        {restaurantNameNepali && (
          <p className="menu-devanagari qr-print-name-nepali" lang="ne">
            {restaurantNameNepali}
          </p>
        )}
        <Image
          alt="QR code for the restaurant menu"
          className="qr-print-image"
          height={1200}
          lang="en"
          src={qrImage}
          unoptimized
          width={1200}
        />
      </section>
    </div>
  );
}
