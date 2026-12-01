"use client";

export function PrintButton() {
  return (
    <button
      className="inline-flex min-h-11 items-center justify-center rounded-lg bg-orange-800 px-4 font-semibold text-white hover:bg-orange-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-800"
      onClick={() => window.print()}
      type="button"
    >
      Print table tent & sticker
    </button>
  );
}
