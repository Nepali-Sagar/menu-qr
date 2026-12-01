import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { logout } from "@/app/auth/actions";
import { DashboardNavigation } from "@/components/dashboard/dashboard-navigation";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  createSupabaseServerClient,
  getSupabaseUser,
} from "@/lib/supabase/server";

export default async function DashboardLayout({
  children,
}: LayoutProps<"/dashboard">) {
  if (!isSupabaseConfigured()) {
    redirect("/login");
  }

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-stone-50 text-sm text-muted-foreground">
          Loading your dashboard…
        </div>
      }
    >
      <DashboardWorkspace>{children}</DashboardWorkspace>
    </Suspense>
  );
}

async function DashboardWorkspace({ children }: { children: ReactNode }) {
  await connection();
  const supabase = await createSupabaseServerClient();
  const user = await getSupabaseUser(supabase);
  if (!user) {
    redirect("/login");
  }

  const displayName =
    typeof user.user_metadata.full_name === "string" &&
    user.user_metadata.full_name.trim()
      ? user.user_metadata.full_name
      : user.email;

  return (
    <div className="flex min-h-screen flex-col bg-stone-50">
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b bg-white px-4 sm:px-6">
        <Link className="font-semibold tracking-wide text-orange-800" href="/dashboard">
          MENUQR
        </Link>
        <div className="flex items-center gap-3">
          <span className="hidden max-w-48 truncate text-sm text-muted-foreground sm:inline">
            {displayName}
          </span>
          <form action={logout}>
            <button
              className="min-h-11 rounded-lg border px-4 text-sm font-medium hover:bg-muted"
              type="submit"
            >
              Log out
            </button>
          </form>
        </div>
      </header>
      <div className="flex flex-1">
        <DashboardNavigation />
        <main className="min-w-0 flex-1 px-4 pb-24 pt-7 sm:px-6 md:px-8 md:pb-10">
          {children}
        </main>
      </div>
    </div>
  );
}
