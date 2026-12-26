"use client";

import { useActionState } from "react";
import { Field, FormMessage, Submit } from "@/components/stamina/form";
import { activateTeam } from "../actions";

export function ActivateForm({ token }: { token: string }) {
  const [state, action] = useActionState(activateTeam, {});
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="token" value={token} />
      <Field label="Contraseña nueva" name="password" type="password" autoComplete="new-password" minLength={4} hint="Mínimo 4 letras o números. Evita 1234 y tu nombre." required />
      <FormMessage state={state} />
      <Submit>Entrar al panel</Submit>
    </form>
  );
}
