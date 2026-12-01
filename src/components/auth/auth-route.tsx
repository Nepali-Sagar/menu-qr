import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type AuthPageMode = "login" | "signup";

export async function AuthRoute({ mode }: { mode: AuthPageMode }) {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error) {
      throw error;
    }

    if (user) {
      redirect("/dashboard");
    }
  }

  return <AuthForm mode={mode} />;
}
