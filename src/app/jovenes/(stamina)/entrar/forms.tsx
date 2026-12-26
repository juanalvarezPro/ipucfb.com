"use client";

import { useActionState, useState } from "react";
import { Field, FormMessage, Submit } from "@/components/stamina/form";
import { cn } from "@/lib/cn";
import { createAccount, loginAccount } from "../actions";

const PIN = { inputMode: "numeric", pattern: "[0-9]{6}", maxLength: 6, type: "password", required: true } as const;

function SignupForm() {
  const [state, action] = useActionState(createAccount, {});
  return (
    <form action={action} className="space-y-5">
      <Field label="Nombre y apellido" name="name" autoComplete="name" required />
      <Field label="WhatsApp" name="whatsapp" type="tel" autoComplete="tel" placeholder="300 123 4567" required />
      <Field label="Crea un PIN" name="pin" autoComplete="new-password" hint="6 números que recuerdes. No uses tu fecha de nacimiento." {...PIN} />
      <label className="flex gap-3 text-smoke">
        <input type="checkbox" name="consent" required className="mt-1 size-5 shrink-0 accent-blaze" />
        <span>
          Autorizo a la IPUC Ferrería Bariloche a guardar mi nombre, WhatsApp y asistencia para el ministerio de jóvenes, y a
          escribirme por WhatsApp sobre mi cuenta (Ley 1581 de 2012). Si soy menor de edad, mi acudiente está de acuerdo.
        </span>
      </label>
      <FormMessage state={state} />
      <Submit>Crear mi cuenta</Submit>
    </form>
  );
}

function LoginForm() {
  const [state, action] = useActionState(loginAccount, {});
  return (
    <form action={action} className="space-y-5">
      <Field label="WhatsApp" name="whatsapp" type="tel" autoComplete="tel" placeholder="300 123 4567" required />
      <Field label="Tu PIN" name="pin" autoComplete="current-password" {...PIN} />
      <FormMessage state={state} />
      <Submit>Entrar</Submit>
    </form>
  );
}

export function EnterForms() {
  const [mode, setMode] = useState<"signup" | "login">("signup");
  return (
    <>
      <div className="mb-6 grid grid-cols-2 border-2 border-bone">
        {(["signup", "login"] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => setMode(m)}
            className={cn("min-h-12 cursor-pointer font-semibold", mode === m ? "bg-bone text-coal" : "text-bone")}
          >
            {m === "signup" ? "Soy nuevo" : "Ya tengo cuenta"}
          </button>
        ))}
      </div>
      {mode === "signup" ? <SignupForm /> : <LoginForm />}
    </>
  );
}
