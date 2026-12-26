import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Coin, StaminaLogo } from "@/components/stamina/brand";
import { currentAccount } from "@/lib/stamina/session";
import { EnterForms } from "./forms";

export const metadata: Metadata = { title: "Entra a STAMINA" };

async function Entry({ searchParams }: Pick<PageProps<"/jovenes/entrar">, "searchParams">) {
  const { qr } = await searchParams;
  if (await currentAccount()) redirect("/jovenes/cuenta");
  return (
    <>
      {qr === "listo" && (
        <p className="mb-6 flex items-center gap-3 bg-blaze px-4 py-3 font-semibold text-coal">
          <Coin className="st-coin-pop size-8" /> ¡Código leído! Tu hora de llegada quedó guardada. Entra y recibe tus STAMS.
        </p>
      )}
      {qr === "vencido" && (
        <p className="mb-6 bg-bone px-4 py-3 font-semibold text-coal">Ese código ya cambió. Escanea el que está en pantalla ahora.</p>
      )}
      <EnterForms />
    </>
  );
}

export default function EntrarPage(props: PageProps<"/jovenes/entrar">) {
  return (
    <main className="mx-auto w-full max-w-md px-5 py-10">
      <StaminaLogo className="mx-auto w-full max-w-xs" />
      <h1 className="st-title mt-8 text-4xl">Tu cuenta, tus STAMS</h1>
      <p className="mb-8 mt-2 text-lg text-smoke">Una sola cuenta para todo el año. Escanea el QR al llegar y desbloquea cada evento.</p>
      <Suspense>
        <Entry searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
