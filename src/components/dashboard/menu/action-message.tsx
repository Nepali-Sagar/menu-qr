import type { MenuActionState } from "@/app/dashboard/menu/actions";

export function MenuActionMessage({ state }: { state: MenuActionState }) {
  if (!state.message) {
    return null;
  }

  const className =
    state.kind === "error"
      ? "bg-red-50 text-red-800"
      : state.kind === "notice"
        ? "bg-amber-50 text-amber-900"
        : "bg-green-50 text-green-800";

  return (
    <p
      aria-live="polite"
      className={`rounded-lg p-3 text-sm leading-5 ${className}`}
      role={state.kind === "error" ? "alert" : "status"}
    >
      {state.message}
    </p>
  );
}
