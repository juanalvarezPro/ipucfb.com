"use client";

import { useActionState } from "react";
import { Field, FormMessage, Submit } from "@/components/stamina/form";
import { enterCalendar } from "./actions";

export function EnterForm() {
  const [state, action] = useActionState(enterCalendar, {});
  return (
    <form action={action} className="space-y-5">
      <Field label="Tu correo" name="email" type="email" autoComplete="email" required />
      <FormMessage state={state} />
      <Submit>Entrar</Submit>
    </form>
  );
}
