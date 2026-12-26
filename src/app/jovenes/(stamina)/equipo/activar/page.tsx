import type { Metadata } from "next";
import { Suspense } from "react";
import { StaminaLogo } from "@/components/stamina/brand";
import { ActivateForm } from "./form";

export const metadata: Metadata = { title: "Activa tu acceso", referrer: "no-referrer" };

async function Activate({ searchParams }: Pick<PageProps<"/jovenes/equipo/activar">, "searchParams">) {
  const { t } = await searchParams;
  return typeof t === "string" ? <ActivateForm token={t} /> : <p>Abre el enlace completo que te enviaron.</p>;
}

export default function ActivarPage(props: PageProps<"/jovenes/equipo/activar">) {
  return (
    <main className="mx-auto w-full max-w-md px-5 py-14">
      <StaminaLogo className="w-full max-w-xs" />
      <h1 className="st-title mt-8 text-4xl">Activa tu acceso</h1>
      <p className="mb-8 mt-2 text-lg text-smoke">Crea la contraseña con la que entrarás al panel.</p>
      <Suspense>
        <Activate searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
