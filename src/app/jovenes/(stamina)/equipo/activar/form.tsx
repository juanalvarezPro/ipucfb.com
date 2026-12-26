"use client";

import { useActionState } from "react";
import { Field, FormMessage, Submit } from "@/components/stamina/form";
import { activateTeam } from "../actions";

export function ActivateForm({ token }: { token: string }) {
  const [state, action] = useActionState(activateTeam, {});
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="token" value={token} />
      <Field label="Contraseña nueva" name="password" type="password" autoComplete="new-password" minLength={10} hint="Mínimo 10 caracteres." required />
      <FormMessage state={state} />
      <Submit>Entrar al panel</Submit>
    </form>
  );
}
