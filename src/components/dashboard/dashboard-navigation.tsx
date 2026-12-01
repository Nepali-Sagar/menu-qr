"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { QrCode, UtensilsCrossed, UserRound } from "lucide-react";

const navigationItems = [
  { label: "Menu", href: "/dashboard/menu", icon: UtensilsCrossed, available: false },
  { label: "Profile", href: "/dashboard/restaurant", icon: UserRound, available: true },
  { label: "QR", href: "/dashboard/qr", icon: QrCode, available: false },
];

export function DashboardNavigation() {
  const currentPath = usePathname();

  return (
    <>
      <nav aria-label="Dashboard" className="hidden w-56 shrink-0 border-r bg-white p-4 md:block">
        <p className="px-3 pb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Workspace
        </p>
        <ul className="space-y-1">
          {navigationItems.map(({ label, href, icon: Icon, available }) => {
            const isCurrent =
              (label === "Profile" && currentPath === "/dashboard/restaurant") ||
              (label === "Menu" && currentPath.startsWith("/dashboard/menu")) ||
              (label === "QR" && currentPath.startsWith("/dashboard/qr"));

            return (
              <li key={label}>
                {available ? (
                  <Link
                    aria-current={isCurrent ? "page" : undefined}
                    className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium ${
                      isCurrent
                        ? "bg-orange-50 text-orange-900"
                        : "text-foreground hover:bg-muted"
                    }`}
                    href={href}
                  >
                    <Icon aria-hidden="true" className="size-4" />
                    {label}
                  </Link>
                ) : (
                  <span
                    aria-disabled="true"
                    className="flex min-h-11 cursor-not-allowed items-center gap-3 rounded-lg px-3 text-sm text-muted-foreground"
                    title="This section is part of a later development step."
                  >
                    <Icon aria-hidden="true" className="size-4" />
                    {label}
                    <span className="ml-auto text-xs">Later</span>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <nav
        aria-label="Dashboard"
        className="fixed inset-x-0 bottom-0 z-10 border-t bg-white/95 px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 backdrop-blur md:hidden"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-3">
          {navigationItems.map(({ label, href, icon: Icon, available }) => {
            const isCurrent =
              (label === "Profile" && currentPath === "/dashboard/restaurant") ||
              (label === "Menu" && currentPath.startsWith("/dashboard/menu")) ||
              (label === "QR" && currentPath.startsWith("/dashboard/qr"));

            return (
              <li key={label}>
                {available ? (
                  <Link
                    aria-current={isCurrent ? "page" : undefined}
                    className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg text-xs font-medium ${
                      isCurrent ? "text-orange-900" : "text-foreground"
                    }`}
                    href={href}
                  >
                    <Icon aria-hidden="true" className="size-5" />
                    {label}
                  </Link>
                ) : (
                  <span
                    aria-disabled="true"
                    className="flex min-h-12 cursor-not-allowed flex-col items-center justify-center gap-1 rounded-lg text-xs text-muted-foreground"
                    title="This section is part of a later development step."
                  >
                    <Icon aria-hidden="true" className="size-5" />
                    {label}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
