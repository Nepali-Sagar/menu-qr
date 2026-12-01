"use client";

export default function MenuError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section
      aria-labelledby="menu-error-title"
      className="mx-auto max-w-2xl rounded-2xl border border-red-200 bg-white p-6 sm:p-8"
      role="alert"
    >
      <h1 className="text-xl font-semibold text-red-900" id="menu-error-title">
        We couldn’t load or save your menu
      </h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        Check your connection and Supabase setup, then try again. If it continues,
        note the error shown in your terminal.
      </p>
      <button
        className="mt-5 min-h-12 rounded-lg bg-orange-800 px-5 font-semibold text-white hover:bg-orange-900"
        onClick={() => reset()}
        type="button"
      >
        Try again
      </button>
    </section>
  );
}
