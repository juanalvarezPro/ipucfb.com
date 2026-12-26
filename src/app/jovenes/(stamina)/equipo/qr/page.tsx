import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/stamina/brand";
import { requireTeam } from "@/lib/stamina/session";
import { QrScreen } from "./screen";

export const metadata: Metadata = { title: "QR de entrada" };

async function Gate() {
  await requireTeam();
  return <QrScreen />;
}

export default function QrPage() {
  return (
    <Suspense fallback={<Loading label="Cargando el QR…" />}>
      <Gate />
    </Suspense>
  );
}
