import QRCode from "qrcode";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ShareMenuButtons } from "@/components/share-menu-buttons";
import { createSupabaseServerClient, getSupabaseUser } from "@/lib/supabase/server";
import { getPublicMenuUrl } from "@/lib/public-menu-url";
import { getQrSiteUrlIssue } from "@/lib/qr-site-url";
import { PrintButton } from "./print-button";
import { QrPrintKit } from "./print-kit";

const qrOptions = {
  errorCorrectionLevel: "Q" as const,
  margin: 4,
  width: 1200,
};

export default function QrPage() {
  return (
    <Suspense
      fallback={
        <p className="mx-auto max-w-4xl py-10 text-sm text-muted-foreground">
          Preparing your QR code…
        </p>
      }
    >
      <QrPageContent />
    </Suspense>
  );
}

async function QrPageContent() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const user = await getSupabaseUser(supabase);
  if (!user) {
    redirect("/login");
  }

  const { data: restaurant, error } = await supabase
    .from("restaurants")
    .select("name, name_ne, slug, is_published, theme")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load your restaurant: ${error.message}`);
  }

  const menuUrl = restaurant?.slug ? getPublicMenuUrl(restaurant.slug) : null;
  const addressIssue = menuUrl ? getQrSiteUrlIssue() : null;
  const canGenerateQr =
    Boolean(restaurant?.is_published && menuUrl) && addressIssue === null;
  let qrPng: string | null = null;
  let qrSvg: string | null = null;
  let printFontClassName = "";

  if (canGenerateQr && menuUrl && restaurant) {
    [qrPng, qrSvg] = await Promise.all([
      QRCode.toDataURL(menuUrl, qrOptions),
      QRCode.toString(menuUrl, { ...qrOptions, type: "svg" }),
    ]);

    if (restaurant.theme === "bold-street") {
      const { printFontClassName: boldStreetFonts } = await import(
        "./fonts/bold-street"
      );
      printFontClassName = boldStreetFonts;
    } else {
      const { printFontClassName: warmCafeFonts } = await import(
        "./fonts/warm-cafe"
      );
      printFontClassName = warmCafeFonts;
    }
  }

  const svgDownloadUrl = qrSvg
    ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrSvg)}`
    : null;
  const restaurantName = restaurant?.name || "Restaurant";

  return (
    <div className="mx-auto max-w-4xl">
      <div className="qr-screen-only">
        <p className="text-sm font-semibold uppercase tracking-wide text-orange-800">
          QR code
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          QR code & print kit
        </h1>
        <p className="mt-2 text-muted-foreground">
          Download your menu QR code or print table signs for your restaurant.
        </p>

        {!restaurant ? (
          <section className="mt-6 rounded-2xl border bg-white p-6">
            <h2 className="text-lg font-semibold">Set up your restaurant first</h2>
            <p className="mt-2 text-muted-foreground">
              Add your restaurant name and menu address, then publish the menu before
              creating its QR code.
            </p>
            <Link
              className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-orange-800 px-4 font-semibold text-white hover:bg-orange-900"
              href="/dashboard/restaurant"
            >
              Open restaurant profile
            </Link>
          </section>
        ) : !restaurant.slug || !restaurant.is_published ? (
          <section className="mt-6 rounded-2xl border bg-white p-6">
            <h2 className="text-lg font-semibold">
              {restaurant.slug ? "Publish your menu first" : "Choose a menu address first"}
            </h2>
            <p className="mt-2 text-muted-foreground">
              {restaurant.slug
                ? "Open your restaurant profile and publish the menu. QR codes are available only for published menus."
                : "Open your restaurant profile, choose and save a menu address, then publish the menu."}
            </p>
            <Link
              className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-orange-800 px-4 font-semibold text-white hover:bg-orange-900"
              href="/dashboard/restaurant"
            >
              Open restaurant profile
            </Link>
          </section>
        ) : (
          <div className="mt-6 space-y-6">
            <section className="rounded-2xl border bg-white p-5 sm:p-6">
              <h2 className="text-lg font-semibold">Public menu address</h2>
              <p className="mt-2 break-all rounded-lg bg-stone-50 p-3 font-mono text-sm">
                {menuUrl}
              </p>
              <p className="mt-3 text-sm text-muted-foreground">
                {addressIssue
                  ? `The configured menu address is ${menuUrl}. If your website address changes later, printed codes may stop working.`
                  : `This QR code points to ${menuUrl}. If your website address changes later, printed codes may stop working.`}
              </p>
              {addressIssue && (
                <p className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
                  {addressIssue}
                </p>
              )}
            </section>

            {qrPng && qrSvg && svgDownloadUrl && menuUrl ? (
              <>
                <section className="grid gap-6 rounded-2xl border bg-white p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-6">
                  <div>
                    <h2 className="text-lg font-semibold">Download your QR code</h2>
                    <p className="mt-2 text-sm text-muted-foreground">
                      This code points directly to your menu and stays the same when
                      you edit menu items.
                    </p>
                    <div className="mt-5 flex flex-wrap gap-3">
                      <a
                        className="inline-flex min-h-11 items-center rounded-lg bg-orange-800 px-4 font-semibold text-white hover:bg-orange-900"
                        download={`${restaurant.slug}-menu-qr.png`}
                        href={qrPng}
                      >
                        Download PNG (1200 px)
                      </a>
                      <a
                        className="inline-flex min-h-11 items-center rounded-lg border px-4 font-semibold hover:bg-muted"
                        download={`${restaurant.slug}-menu-qr.svg`}
                        href={svgDownloadUrl}
                      >
                        Download SVG
                      </a>
                    </div>
                  </div>
                  <Image
                    alt={`QR code for ${restaurantName} menu`}
                    className="mx-auto size-56 max-w-full"
                    height={1200}
                    lang="en"
                    src={qrPng}
                    unoptimized
                    width={1200}
                  />
                </section>

                <section className="rounded-2xl border bg-white p-5 sm:p-6">
                  <h2 className="text-lg font-semibold">Share your menu</h2>
                  <p className="mb-4 mt-2 text-sm text-muted-foreground">
                    Share the link directly or use a social app.
                  </p>
                  <ShareMenuButtons title={restaurantName} url={menuUrl} />
                </section>

                <section className="rounded-2xl border bg-white p-5 sm:p-6">
                  <h2 className="text-lg font-semibold">Print kit</h2>
                  <p className="mb-4 mt-2 text-sm text-muted-foreground">
                    Print the A5 table tent and 8 × 8 cm sticker. In the print dialog,
                    choose the paper size and Save as PDF if needed.
                  </p>
                  <PrintButton />
                </section>
              </>
            ) : null}
          </div>
        )}
      </div>

      {qrPng && restaurant && menuUrl && (
        <QrPrintKit
          address={menuUrl}
          fontClassName={printFontClassName}
          qrImage={qrPng}
          restaurantName={restaurantName}
          restaurantNameNepali={restaurant.name_ne}
          theme={restaurant.theme}
        />
      )}
    </div>
  );
}
