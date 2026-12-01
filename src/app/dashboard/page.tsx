import Link from "next/link";
import { redirect } from "next/navigation";
import { logout } from "@/app/auth/actions";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  if (!isSupabaseConfigured()) {
    redirect("/login");
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    throw error;
  }
  if (!user) {
    redirect("/login");
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-5 py-10 sm:px-8">
      <header className="flex items-center justify-between gap-4 border-b pb-5">
        <Link className="font-semibold tracking-wide text-orange-800" href="/">
          MENUQR
        </Link>
        <form action={logout}>
          <button
            className="min-h-11 rounded-lg border px-4 text-sm font-medium hover:bg-muted"
            type="submit"
          >
            Log out
          </button>
        </form>
      </header>
      <section className="py-12">
        <p className="text-sm font-medium text-orange-800">OWNER DASHBOARD</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">You’re logged in</h1>
        <p className="mt-3 text-muted-foreground">
          Your protected MenuQR dashboard is ready. Restaurant setup and menu
          management are the next development steps.
        </p>
      </section>
    </main>
  );
}
