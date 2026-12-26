"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/cn";

export type FormState = { error?: string; ok?: string };

/** Los campos secretos traen un botón para ver lo que se escribe. */
export function Field({ label, hint, type, ...props }: { label: string; hint?: string } & ComponentProps<"input">) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const secret = type === "password";
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          {...props}
          id={id}
          type={secret && visible ? "text" : type}
          aria-describedby={hint && `${id}-hint`}
          className={cn(
            "h-13 w-full border-2 border-coal-line bg-coal px-4 text-lg text-bone placeholder:text-smoke/60 focus:border-coin focus:outline-none",
            secret && "pe-24",
          )}
        />
        {secret && (
          <button
            type="button"
            aria-controls={id}
            onClick={() => setVisible(!visible)}
            className="absolute inset-y-0 end-0 min-w-20 cursor-pointer px-4 font-semibold text-bone underline underline-offset-4 hover:text-coin"
          >
            {visible ? "Ocultar" : "Ver"}
          </button>
        )}
      </div>
      {hint && (
        <span id={`${id}-hint`} className="mt-1 block text-sm text-smoke">
          {hint}
        </span>
      )}
    </div>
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
