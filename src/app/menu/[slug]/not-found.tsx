export default function PublicMenuNotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-50 px-4 text-stone-950">
      <section className="w-full max-w-md rounded-2xl border bg-white p-8 text-center shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wide text-orange-800">
          MenuQR
        </p>
        <p className="mt-4 text-sm font-semibold text-stone-500">404</p>
        <h1 className="mt-3 text-2xl font-semibold">Menu not found</h1>
        <p className="mt-2 text-sm leading-6 text-stone-600">
          This menu does not exist or is currently unpublished.
        </p>
      </section>
    </main>
  );
}
