"use client";

import type { ComponentProps, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/components/stamina/form";
import { cn } from "@/lib/cn";

export const control = "min-h-11 w-full border-2 border-ash/40 bg-white px-3 text-base text-coal focus:border-blaze focus:outline-none";

export function Labeled({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block text-sm font-semibold", className)}>
      <span className="mb-1 block">{label}</span>
      {children}
    </label>
  );
}

export function Action({ children, className, disabled, ...props }: ComponentProps<"button">) {
  const { pending } = useFormStatus();
  return (
    <button
      {...props}
      disabled={pending || disabled}
      className={cn("min-h-11 cursor-pointer bg-coal px-4 font-semibold text-bone hover:bg-rust disabled:cursor-not-allowed disabled:opacity-50", className)}
    >
      {pending ? "Guardando…" : children}
    </button>
  );
}

export function Result({ state }: { state: FormState }) {
  if (!state.error && !state.ok) return null;
  return (
    <span role={state.error ? "alert" : "status"} className={cn("font-bold", state.error ? "text-rust" : "text-coal")}>
      {state.error ?? state.ok}
    </span>
  );
}

export function Chips<T extends string>({ options, value, onChange }: { options: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(([v, text]) => (
        <button
          key={v}
          type="button"
          aria-pressed={v === value}
          onClick={() => onChange(v)}
          className={cn("min-h-11 cursor-pointer border-2 border-coal px-4 font-semibold", v === value ? "bg-coal text-bone" : "hover:bg-bone-deep")}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
