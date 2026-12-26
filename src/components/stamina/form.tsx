"use client";

import type { ComponentProps, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/cn";

export type FormState = { error?: string; ok?: string };

export function Field({ label, hint, ...props }: { label: string; hint?: string } & ComponentProps<"input">) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-semibold">{label}</span>
      <input
        {...props}
        className="h-13 w-full border-2 border-coal-line bg-coal px-4 text-lg text-bone placeholder:text-smoke/60 focus:border-coin focus:outline-none"
      />
      {hint && <span className="mt-1 block text-sm text-smoke">{hint}</span>}
    </label>
  );
}

export function Submit({ children, className }: { children: ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      className={cn(
        "st-title st-pixel min-h-13 w-full cursor-pointer bg-blaze px-6 py-3 text-xl text-coal transition hover:bg-coin disabled:cursor-wait disabled:opacity-60",
        className,
      )}
    >
      {pending ? "Un momento…" : children}
    </button>
  );
}

export function FormMessage({ state }: { state: FormState }) {
  if (!state.error && !state.ok) return null;
  return (
    <p role={state.error ? "alert" : "status"} className={cn("px-4 py-3 font-semibold text-coal", state.error ? "bg-blaze" : "bg-coin")}>
      {state.error ?? state.ok}
    </p>
  );
}
