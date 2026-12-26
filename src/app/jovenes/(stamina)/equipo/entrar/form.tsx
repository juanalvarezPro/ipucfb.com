"use client";

import { useActionState } from "react";
import { Field, FormMessage, Submit } from "@/components/stamina/form";
import { loginTeam } from "../actions";

export function TeamLogin() {
  const [state, action] = useActionState(loginTeam, {});
  return (
    <form action={action} className="space-y-5">
      <Field label="Correo" name="email" type="email" autoComplete="username" required />
      <Field label="Contraseña" name="password" type="password" autoComplete="current-password" required />
      <FormMessage state={state} />
      <Submit>Entrar</Submit>
    </form>
  );
}
