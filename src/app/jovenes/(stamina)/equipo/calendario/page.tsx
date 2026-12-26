import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Loading, StaminaLogo } from "@/components/stamina/brand";
import { getPrisma } from "@/lib/prisma";
import { currentReviewer } from "@/lib/stamina/session";
import { LiveRefresh } from "../live-refresh";
import { leaveCalendar } from "./actions";
import { Calendar } from "./calendar";
import { EnterForm } from "./enter-form";

export const metadata: Metadata = { title: "Calendario del equipo" };

function getCalendar() {
  const db = getPrisma();
  return Promise.all([
    db.youthEvent.findMany({
      where: { status: { not: "CANCELLED" } },
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
      include: { notes: { orderBy: [{ createdAt: "asc" }, { id: "asc" }] } },
    }),
    db.youthEventReview.findMany(),
    db.youthMotto.findMany({ orderBy: [{ createdAt: "asc" }, { id: "asc" }] }),
    // Nunca el correo ni las claves.
    db.youthTeamMember.findMany({
      select: { id: true, name: true, mottoId: true, paletteId: true, logoId: true },
      orderBy: { name: "asc" },
    }),
    db.youthLogo.findMany({ orderBy: [{ createdAt: "asc" }, { id: "asc" }] }),
  ]);
}
export type CalendarEvent = Awaited<ReturnType<typeof getCalendar>>[0][number];
export type Review = Awaited<ReturnType<typeof getCalendar>>[1][number];
export type Motto = Awaited<ReturnType<typeof getCalendar>>[2][number];
export type Member = Awaited<ReturnType<typeof getCalendar>>[3][number];
export type Logo = Awaited<ReturnType<typeof getCalendar>>[4][number];

async function Content() {
  const me = await currentReviewer();
  if (!me) {
    return (
      <main className="mx-auto w-full max-w-md px-5 py-12">
        <h1 className="st-title text-4xl">Calendario del equipo</h1>
        <p className="mb-8 mt-2 text-lg text-smoke">Escribe tu correo para votar, revisar las propuestas de 2027 y anotar quién hace qué.</p>
        <EnterForm />
      </main>
    );
  }
  const [events, reviews, mottos, team, logos] = await getCalendar();
  return (
    <>
      <LiveRefresh />
      <form action={leaveCalendar} className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 px-5 pt-4 text-smoke">
        Entraste como {me.name}.
        <button className="min-h-11 cursor-pointer font-semibold text-bone underline underline-offset-4">No soy yo</button>
      </form>
      <Calendar me={me.id} events={events} reviews={reviews} mottos={mottos} team={team} logos={logos} />
    </>
  );
}

export default function CalendarioPage() {
  return (
    <>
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
