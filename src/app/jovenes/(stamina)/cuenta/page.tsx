import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Lock } from "lucide-react";
import { Coin, Loading, StaminaLogo } from "@/components/stamina/brand";
import { REASON_LABEL } from "@/config/stamina";
import { cn } from "@/lib/cn";
import { getPrisma } from "@/lib/prisma";
import type { ScanResult } from "@/lib/stamina/checkin";
import { isOpen, opensAt } from "@/lib/stamina/rules";
import { requireAccount } from "@/lib/stamina/session";
import { formatDay, formatLong, formatMonth, formatTime } from "@/lib/stamina/time";
import { logoutAccount } from "../actions";

export const metadata: Metadata = { title: "Mi cuenta STAMINA" };

const ARRIVAL = { EARLY: "Llegaste a orar", ON_TIME: "Llegaste puntual", LATE: "Llegaste" } as const;

const SCAN_TEXT: Record<Exclude<ScanResult, "ok">, string> = {
  repetido: "Ya habías registrado tu llegada a este evento. ¡Disfrútalo!",
  cerrado: "Ahora no hay ningún evento abierto. El QR se activa una hora antes de empezar.",
  vencido: "Ese código ya cambió. Escanea el que está en pantalla ahora.",
};

async function Account({ searchParams }: Pick<PageProps<"/jovenes/cuenta">, "searchParams">) {
  const me = await requireAccount();
  const { qr } = await searchParams;
  const db = getPrisma();
  const now = new Date();

  const [events, checkIns, entries, sum, rewards, registered] = await Promise.all([
    db.youthEvent.findMany({ where: { status: { not: "CANCELLED" } }, orderBy: { startsAt: "asc" } }),
    db.youthCheckIn.findMany({ where: { accountId: me.id }, include: { entries: true }, orderBy: { arrivedAt: "desc" } }),
    db.youthStamEntry.findMany({
      where: { accountId: me.id },
      orderBy: { createdAt: "desc" },
      take: 12,
      include: { event: { select: { title: true } }, reward: { select: { title: true } } },
    }),
    db.youthStamEntry.aggregate({ where: { accountId: me.id }, _sum: { amount: true } }),
    db.youthReward.findMany({ where: { active: true }, orderBy: { cost: "asc" } }),
    db.youthRegistration.findFirst({ where: { whatsapp: me.whatsapp }, select: { id: true } }),
  ]);

  const balance = sum._sum.amount ?? 0;
  const mine = new Map(checkIns.map((c) => [c.eventId, c]));
  const next = events.find((e) => e.endsAt >= now && !mine.has(e.id));
  const open = next && isOpen(next, now);
  const latest = qr === "ok" ? checkIns[0] : undefined;
  const latestEvent = latest && events.find((e) => e.id === latest.eventId);
  const months = Map.groupBy(events, (e) => formatMonth(e.startsAt));

  return (
    <>
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 pt-6">
        <StaminaLogo className="w-36" />
        <form action={logoutAccount}>
          <button className="min-h-11 cursor-pointer font-semibold text-smoke underline-offset-4 hover:underline">Salir</button>
        </form>
      </header>

      {latest && latestEvent && (
        <section role="status" className="mt-6 bg-blaze text-coal">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-8 gap-y-4 px-5 py-8">
            <Coin className="st-coin-pop size-24" />
            <div>
              <p className="font-semibold">
                {ARRIVAL[latest.arrival]} · {formatTime(latest.arrivedAt)}
              </p>
              <h2 className="st-title text-4xl sm:text-5xl">{latestEvent.title}</h2>
              <p className="st-title mt-2 text-2xl">+{latest.entries.reduce((a, e) => a + e.amount, 0)} STAMS</p>
            </div>
          </div>
        </section>
      )}
      {typeof qr === "string" && qr in SCAN_TEXT && (
        <p role="status" className="mt-6 bg-bone px-5 py-4 text-center font-semibold text-coal">
          {SCAN_TEXT[qr as keyof typeof SCAN_TEXT]}
        </p>
      )}

      <main className="mx-auto max-w-5xl px-5 pb-20">
        <section className="grid gap-8 py-10 md:grid-cols-2 md:items-end">
          <div>
            <h1 className="text-xl text-smoke">Hola, {me.name.split(" ")[0]}. Tienes</h1>
            <p className="st-title mt-1 flex items-center gap-4 text-7xl text-coin sm:text-8xl">
              <Coin className="size-16" /> {balance}
            </p>
            <p className="mt-2 text-lg">
              STAMS · {checkIns.length} {checkIns.length === 1 ? "evento desbloqueado" : "eventos desbloqueados"}
            </p>
          </div>
          {next && (
            <div className={cn("st-pixel p-6", open ? "bg-blaze text-coal" : "bg-coal-soft")}>
              <h2 className="st-title text-2xl">{open ? "Hay un evento abierto" : "Próximo nivel"}</h2>
              <p className="mt-1 text-lg first-letter:uppercase">
                {formatLong(next.startsAt)}
                {next.timeConfirmed ? `, ${formatTime(next.startsAt)}` : ""}
              </p>
              <p className={cn("mt-3", !open && "text-smoke")}>
                {open
                  ? "Abre la cámara de tu celular y apunta al QR de la entrada para desbloquearlo."
                  : next.timeConfirmed
                    ? `Se desbloquea desde las ${formatTime(opensAt(next))} con el QR de la entrada.`
                    : "La hora se confirma pronto. Se desbloquea con el QR de la entrada."}
              </p>
            </div>
          )}
        </section>

        {!registered && (
          <p className="border-2 border-coin px-5 py-4">
            Te falta la encuesta para que el equipo te conozca.{" "}
            <Link href="/jovenes#inscripcion" className="font-bold text-coin underline underline-offset-4">
              Llénala en 3 minutos
            </Link>
          </p>
        )}

        <section className="py-10">
          <h2 className="st-title text-3xl">Tu mapa 2027</h2>
          <p className="mb-6 text-smoke">Cada llegada abre un nivel. Lo que sigue bloqueado es sorpresa.</p>
          <div className="grid gap-x-8 gap-y-8 md:grid-cols-2">
            {[...months].map(([month, list]) => (
              <div key={month}>
                <h3 className="st-title mb-3 border-b-4 border-coal-line pb-1 text-xl">{month}</h3>
                <ul className="flex flex-wrap gap-2">
                  {list.map((e) => {
                    const c = mine.get(e.id);
                    if (c) {
                      return (
                        <li key={e.id} className="w-full bg-blaze px-4 py-3 text-coal">
                          <span className="flex items-baseline justify-between gap-3">
                            <b className="text-lg leading-tight">{e.title}</b>
                            <span className="st-title shrink-0">+{c.entries.reduce((a, x) => a + x.amount, 0)}</span>
                          </span>
                          <span className="block text-sm">
                            {[formatDay(e.startsAt), e.theme].filter(Boolean).join(" · ")}
                          </span>
                          {e.verse && e.verseUrl && (
                            <a href={e.verseUrl} target="_blank" rel="noopener noreferrer" className="inline-block py-1 text-sm font-bold underline underline-offset-2">
                              {e.verse}
                            </a>
                          )}
                        </li>
                      );
                    }
                    if (e.endsAt < now) {
                      return (
                        <li key={e.id} className="w-full border-2 border-coal-line px-4 py-2 text-smoke">
                          {formatDay(e.startsAt)} · {e.title}
                        </li>
                      );
                    }
                    // Al navegador no se manda nada de lo que viene: ni título, ni tipo, ni fecha.
                    return (
                      <li key={e.id} className="grid size-12 place-items-center bg-coal-soft text-smoke">
                        <Lock className="size-5" aria-label="Bloqueado" />
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <div className="grid gap-12 md:grid-cols-2">
          <section>
            <h2 className="st-title text-3xl">Tienda</h2>
            <p className="mb-5 text-smoke">Para canjear, habla con el equipo de jóvenes.</p>
            <ul className="space-y-4">
              {rewards.map((r) => (
                <li key={r.id}>
                  <span className="flex justify-between gap-3">
                    <span>{r.title}</span>
                    <span className="st-title shrink-0 text-coin">{r.cost}</span>
                  </span>
                  <span className="mt-1 block h-2 bg-coal-soft">
                    <span className="block h-full bg-coin" style={{ width: `${Math.max(0, Math.min(100, (balance / r.cost) * 100))}%` }} />
                  </span>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="st-title mb-5 text-3xl">Movimientos</h2>
            {entries.length === 0 && <p className="text-smoke">Aún no tienes STAMS. Escanea el QR en el próximo evento.</p>}
            <ul className="divide-y divide-coal-line">
              {entries.map((e) => (
                <li key={e.id} className="flex justify-between gap-4 py-3">
                  <span>
                    {REASON_LABEL[e.reason]}
                    <span className="block text-sm text-smoke">{e.reward?.title ?? e.event?.title ?? e.note ?? formatLong(e.createdAt)}</span>
                  </span>
                  <span className={cn("st-title shrink-0 text-xl", e.amount < 0 ? "text-smoke" : "text-coin")}>
                    {e.amount > 0 ? "+" : ""}
                    {e.amount}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </>
  );
}

export default function CuentaPage(props: PageProps<"/jovenes/cuenta">) {
  return (
    <Suspense fallback={<Loading label="Cargando tu cuenta…" />}>
      <Account searchParams={props.searchParams} />
    </Suspense>
  );
}
