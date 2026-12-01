import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  createSupabaseServerClient,
  getSupabaseUser,
} from "@/lib/supabase/server";

type AuthPageMode = "login" | "signup";

export async function AuthRoute({ mode }: { mode: AuthPageMode }) {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const user = await getSupabaseUser(supabase);

    if (user) {
      redirect("/dashboard");
    }
  }

  return <AuthForm mode={mode} />;
}
