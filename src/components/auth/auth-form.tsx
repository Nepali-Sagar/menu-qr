"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { siteUrl } from "@/lib/config";

type AuthMode = "login" | "signup" | "forgot-password" | "reset-password";

const authConfigurationMessage =
  "Connect your Supabase project to continue. Add its Project URL and anon key to .env.local, then restart the development server.";

function friendlyAuthError(message: string) {
  const normalized = message.toLowerCase();

  if (normalized.includes("invalid login credentials")) {
    return "That email and password combination is not correct.";
  }
  if (normalized.includes("already registered") || normalized.includes("already exists")) {
    return "An account with this email already exists. Try logging in instead.";
  }
  if (normalized.includes("weak password") || normalized.includes("password should")) {
    return "Choose a stronger password with at least 8 characters.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Please confirm your email using the link we sent you.";
  }
  if (normalized.includes("rate limit") || normalized.includes("too many requests")) {
    return "Too many attempts. Please wait a little while and try again.";
  }
  return "We could not complete that request. Check your details and try again.";
}

const inputClassName =
  "mt-2 h-12 w-full rounded-lg border border-input bg-background px-3 text-base shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring";

export function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const configured = isSupabaseConfigured();

  const titles: Record<AuthMode, string> = {
    login: "Welcome back",
    signup: "Create your owner account",
    "forgot-password": "Reset your password",
    "reset-password": "Choose a new password",
  };
  const descriptions: Record<AuthMode, string> = {
    login: "Log in to manage your restaurant menu.",
    signup: "Sign up to start setting up your restaurant menu.",
    "forgot-password": "We will email you a secure password reset link.",
    "reset-password": "Use a strong password you have not used before.",
  };
  const submitLabels: Record<AuthMode, string> = {
    login: "Log in",
    signup: "Create account",
    "forgot-password": "Send reset link",
    "reset-password": "Save new password",
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsError(false);

    if (!configured) {
      setIsError(true);
      setMessage(authConfigurationMessage);
      return;
    }

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const fullName = String(formData.get("fullName") ?? "").trim();
    const confirmPassword = String(formData.get("confirmPassword") ?? "");

    if (mode === "reset-password" && password !== confirmPassword) {
      setIsError(true);
      setMessage("The passwords do not match.");
      return;
    }

    if (
      (mode === "signup" || mode === "reset-password") &&
      password.length < 8
    ) {
      setIsError(true);
      setMessage("Choose a password with at least 8 characters.");
      return;
    }

    setIsSubmitting(true);

    try {
      const supabase = createSupabaseBrowserClient();

      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;

        const requestedPath = searchParams.get("next");
        const nextPath =
          requestedPath?.startsWith("/") &&
          !requestedPath.startsWith("//") &&
          !requestedPath.includes("\\")
            ? requestedPath
            : "/dashboard";
        router.replace(nextPath);
        router.refresh();
        return;
      }

      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
            emailRedirectTo: `${siteUrl}/auth/callback?next=/dashboard`,
          },
        });
        if (error) throw error;

        if (data.session) {
          router.replace("/dashboard");
          router.refresh();
          return;
        }

        setMessage("Account created. Check your email to confirm your address before logging in.");
        return;
      }

      if (mode === "forgot-password") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${siteUrl}/auth/callback?next=/reset-password`,
        });
        if (error) throw error;

        setMessage("If an account exists for that email, a password reset link is on its way.");
        return;
      }

      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;

      setMessage("Your password has been updated. You can now log in.");
      router.replace("/login");
      router.refresh();
    } catch (error) {
      setIsError(true);
      setMessage(
        error instanceof Error
          ? friendlyAuthError(error.message)
          : "We could not complete that request. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const needsEmail = mode !== "reset-password";
  const needsPassword = mode === "login" || mode === "signup" || mode === "reset-password";

  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-50 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border bg-white p-6 shadow-sm sm:p-8">
        <Link href="/" className="text-sm font-semibold tracking-wide text-orange-800">
          MENUQR
        </Link>
        <h1 className="mt-6 text-2xl font-semibold tracking-tight">{titles[mode]}</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{descriptions[mode]}</p>

        {searchParams.get("error") === "auth-callback" && (
          <p role="alert" className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-800">
            That email link could not be verified. Request a new link and try again.
          </p>
        )}

        {!configured && (
          <p role="status" className="mt-5 rounded-lg bg-amber-50 p-3 text-sm leading-6 text-amber-900">
            Supabase is not configured yet. {authConfigurationMessage}
          </p>
        )}

        <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
          {mode === "signup" && (
            <label className="block text-sm font-medium" htmlFor="fullName">
              Full name
              <input
                autoComplete="name"
                className={inputClassName}
                id="fullName"
                maxLength={120}
                name="fullName"
                required
              />
            </label>
          )}

          {needsEmail && (
            <label className="block text-sm font-medium" htmlFor="email">
              Email
              <input
                autoComplete="email"
                className={inputClassName}
                id="email"
                name="email"
                required
                type="email"
              />
            </label>
          )}

          {needsPassword && (
            <label className="block text-sm font-medium" htmlFor="password">
              {mode === "reset-password" ? "New password" : "Password"}
              <span className="relative mt-2 block">
                <input
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  className={`${inputClassName} pr-20`}
                  id="password"
                  minLength={mode === "login" ? undefined : 8}
                  name="password"
                  required
                  type={showPassword ? "text" : "password"}
                />
                <button
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 min-w-16 px-3 text-sm font-medium text-muted-foreground"
                  onClick={() => setShowPassword((visible) => !visible)}
                  type="button"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </span>
            </label>
          )}

          {mode === "reset-password" && (
            <label className="block text-sm font-medium" htmlFor="confirmPassword">
              Confirm new password
              <input
                autoComplete="new-password"
                className={inputClassName}
                id="confirmPassword"
                minLength={8}
                name="confirmPassword"
                required
                type={showPassword ? "text" : "password"}
              />
            </label>
          )}

          {message && (
            <p
              aria-live="polite"
              className={`rounded-lg p-3 text-sm leading-6 ${
                isError ? "bg-red-50 text-red-800" : "bg-green-50 text-green-800"
              }`}
              role={isError ? "alert" : "status"}
            >
              {message}
            </p>
          )}

          <button
            className="h-12 w-full rounded-lg bg-orange-800 px-4 text-base font-semibold text-white transition hover:bg-orange-900 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isSubmitting || !configured}
            type="submit"
          >
            {isSubmitting ? "Please wait…" : submitLabels[mode]}
          </button>
        </form>

        <nav className="mt-6 flex min-h-11 flex-wrap items-center justify-between gap-3 text-sm">
          {mode === "login" && (
            <>
              <Link className="underline underline-offset-4" href="/forgot-password">
                Forgot password?
              </Link>
              <Link className="font-medium text-orange-900 underline underline-offset-4" href="/signup">
                Create an account
              </Link>
            </>
          )}
          {mode === "signup" && (
            <Link className="font-medium text-orange-900 underline underline-offset-4" href="/login">
              Already have an account? Log in
            </Link>
          )}
          {(mode === "forgot-password" || mode === "reset-password") && (
            <Link className="font-medium text-orange-900 underline underline-offset-4" href="/login">
              Back to log in
            </Link>
          )}
        </nav>
      </section>
    </main>
  );
}
