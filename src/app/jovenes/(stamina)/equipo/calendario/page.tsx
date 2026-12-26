import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Loading, StaminaLogo } from "@/components/stamina/brand";
import { getPrisma } from "@/lib/prisma";
import { requireTeam } from "@/lib/stamina/session";
import { LiveRefresh } from "../live-refresh";
import { Calendar } from "./calendar";

export const metadata: Metadata = { title: "Calendario del equipo" };

function getCalendar() {
  const db = getPrisma();
  return Promise.all([
    db.youthEvent.findMany({ where: { status: { not: "CANCELLED" } }, orderBy: [{ startsAt: "asc" }, { id: "asc" }] }),
    db.youthEventReview.findMany(),
    db.youthMotto.findMany({ orderBy: [{ createdAt: "asc" }, { id: "asc" }] }),
    // Solo quien ya activó su acceso; nunca el correo ni las claves.
    db.youthTeamMember.findMany({
      where: { passwordHash: { not: null } },
      select: { id: true, name: true, mottoId: true },
      orderBy: { name: "asc" },
    }),
  ]);
}
export type CalendarEvent = Awaited<ReturnType<typeof getCalendar>>[0][number];
export type Review = Awaited<ReturnType<typeof getCalendar>>[1][number];
export type Motto = Awaited<ReturnType<typeof getCalendar>>[2][number];
export type Member = Awaited<ReturnType<typeof getCalendar>>[3][number];

async function Content() {
  const me = await requireTeam();
  const [events, reviews, mottos, team] = await getCalendar();
  return <Calendar me={me.id} events={events} reviews={reviews} mottos={mottos} team={team} />;
}

export default function CalendarioPage() {
  return (
    <>
      <LiveRefresh />
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 pt-6">
        <StaminaLogo className="w-36" />
        <Link href="/jovenes/equipo" className="py-3 font-semibold hover:text-coin">
          Ir al panel
        </Link>
      </header>
      <Suspense fallback={<Loading label="Cargando el calendario…" />}>
        <Content />
      </Suspense>
    </>
  );
}
