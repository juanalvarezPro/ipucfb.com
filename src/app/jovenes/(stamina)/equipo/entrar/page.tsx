import type { Metadata } from "next";
import { StaminaLogo } from "@/components/stamina/brand";
import { TeamLogin } from "./form";

export const metadata: Metadata = { title: "Panel del equipo" };

export default function EquipoEntrarPage() {
  return (
    <main className="mx-auto w-full max-w-md px-5 py-14">
      <StaminaLogo className="w-full max-w-xs" />
      <h1 className="st-title mb-8 mt-8 text-4xl">Panel del equipo</h1>
      <TeamLogin />
    </main>
  );
}
