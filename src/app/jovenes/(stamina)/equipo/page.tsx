import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Coin, Loading, StaminaLogo } from "@/components/stamina/brand";
import { MANUAL_BONUS, REASON_LABEL, TYPE_LABEL } from "@/config/stamina";
import { getPanel } from "@/lib/stamina/panel";
import { STREAK_STAMS, findOpenEvent, opensAt } from "@/lib/stamina/rules";
import { requireTeam } from "@/lib/stamina/session";
import { formatDay, formatLong, formatTime } from "@/lib/stamina/time";
import { logoutTeam } from "./actions";
import { LiveRefresh } from "./live-refresh";
import { People } from "./people";
import { Schedule } from "./schedule";

export const metadata: Metadata = { title: "Panel del equipo" };

const ARRIVAL = { EARLY: "Llegó a orar", ON_TIME: "Puntual", LATE: "Tarde" } as const;

async function Panel() {
  const me = await requireTeam();
  const { events, people, rewards, surveys, accounts, given } = await getPanel(me.role);
  const now = new Date();

  const live = events.filter((e) => e.status !== "CANCELLED");
  const open = findOpenEvent(live, now);
  const focus = open ?? live.find((e) => e.startsAt > now);
  const arrivals = open
    ? people
        .flatMap((p) => p.checkIns.filter((c) => c.eventId === open.id).map((c) => ({ ...c, name: p.name })))
        .sort((a, b) => b.arrivedAt.getTime() - a.arrivedAt.getTime())
    : [];
  const past = live.filter((e) => e.endsAt < now);
  const average = past.length ? Math.round(past.reduce((a, e) => a + e._count.checkIns, 0) / past.length) : null;
  const recent = past.slice(-12);
  const peak = Math.max(1, ...recent.map((e) => e._count.checkIns));
  const pending = live.filter((e) => e.endsAt >= now && (e.status !== "CONFIRMED" || !e.timeConfirmed)).length;

  const figures: [string | number, string][] = [
    [accounts, "jóvenes con cuenta"],
    [surveys, "encuestas llenas"],
    [average ?? "–", "asistencia promedio"],
    [given, "STAMS entregados"],
    [pending, "eventos por confirmar"],
  ];

  return (
    <>
      {open && <LiveRefresh />}
      <header className="bg-coal text-bone">
        <div className="mx-auto max-w-6xl px-5 pb-10 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <StaminaLogo className="w-40" />
            <nav className="flex flex-wrap items-center gap-x-6 font-semibold">
              <Link href="/jovenes/equipo/calendario" className="py-3 text-coin hover:text-bone">Calendario y lema</Link>
              <a href="#cronograma" className="py-3 hover:text-coin">Cronograma</a>
              <a href="#jovenes" className="py-3 hover:text-coin">Jóvenes</a>
              <a href="#stams" className="py-3 hover:text-coin">STAMS</a>
              <form action={logoutTeam}>
                <button className="min-h-11 cursor-pointer text-smoke hover:text-bone">Salir</button>
              </form>
            </nav>
          </div>

          <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <div>
              <p className="text-lg text-smoke">Hola, {me.name.split(" ")[0]}. {open ? "Está pasando ahora:" : "Lo que sigue:"}</p>
              {focus ? (
                <>
                  <h1 className="st-title mt-2 text-4xl sm:text-6xl">{focus.title}</h1>
                  <p className="mt-4 text-xl first-letter:uppercase">
                    {formatLong(focus.startsAt)}, {formatTime(focus.startsAt)}
                    {!focus.timeConfirmed && " (hora sin confirmar)"}
                  </p>
                  <p className="text-smoke">
                    {TYPE_LABEL[focus.type]}
                    {focus.theme && ` · ${focus.theme}`}
                  </p>
                  <p className="mt-1 text-smoke">
                    Predica: {focus.preacher ?? "por definir"} · Alabanza: {focus.worship ?? "por definir"}
                  </p>
                </>
              ) : (
                <h1 className="st-title mt-2 text-5xl">Barra llena</h1>
              )}
              <Link href="/jovenes/equipo/qr" className="st-title st-pixel mt-7 inline-block bg-blaze px-8 py-4 text-2xl text-coal hover:bg-coin">
                Mostrar el QR
              </Link>
              {!open && focus && <p className="mt-3 text-smoke">Se enciende solo a las {formatTime(opensAt(focus))} de ese día.</p>}
            </div>

            {open ? (
              <div className="st-pixel bg-bone p-5 text-coal">
                <h2 className="st-title flex items-baseline justify-between text-2xl">
                  Llegadas <span className="text-5xl text-rust">{arrivals.length}</span>
                </h2>
                {arrivals.length === 0 && <p className="mt-2 text-ash">Nadie ha escaneado todavía.</p>}
                <ul className="mt-3 max-h-72 divide-y divide-coal/15 overflow-y-auto">
                  {arrivals.map((a) => (
                    <li key={a.id} className="flex justify-between gap-4 py-2">
                      <b>{a.name}</b>
                      <span className="shrink-0 text-ash">
                        {ARRIVAL[a.arrival]} · {formatTime(a.arrivedAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              recent.length > 0 && (
                <div>
                  <h2 className="st-title mb-4 text-2xl">Asistencia reciente</h2>
                  <ul className="space-y-2">
                    {recent.map((e) => (
                      <li key={e.id} className="grid grid-cols-[4.5rem_minmax(0,1fr)_2.5rem] items-center gap-3" title={e.title}>
                        <span className="text-sm text-smoke">{formatDay(e.startsAt)}</span>
                        <span className="h-5 bg-coal-soft">
                          <span className="block h-full bg-blaze" style={{ width: `${(e._count.checkIns / peak) * 100}%` }} />
                        </span>
                        <b className="text-right">{e._count.checkIns}</b>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            )}
          </div>

          <dl className="mt-10 flex flex-wrap gap-x-12 gap-y-5">
            {figures.map(([n, text]) => (
              <div key={text} className="flex flex-col-reverse">
                <dt className="text-smoke">{text}</dt>
                <dd className="st-title text-5xl text-coin">{n}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      <main className="bg-bone text-coal">
        <section id="cronograma" className="mx-auto max-w-6xl px-5 py-14">
          <h2 className="st-title mb-6 text-4xl">Cronograma 2027</h2>
          {events.length === 0 ? <p className="text-ash">Falta cargar el cronograma en la base de datos.</p> : <Schedule events={events} now={now} />}
        </section>

        <section id="jovenes" className="mx-auto max-w-6xl px-5 py-14">
          <h2 className="st-title text-4xl">Jóvenes</h2>
          <p className="mb-6 text-ash">Toca un nombre para ver su encuesta, dar bonos, canjear o corregir una asistencia.</p>
          <People people={people} events={events} rewards={rewards} now={now} />
        </section>

        <section id="stams" className="bg-bone-deep">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 py-14 md:grid-cols-2">
            <div>
              <h2 className="st-title mb-5 text-4xl">Cómo se ganan</h2>
              <h3 className="font-bold">El QR los da solo</h3>
              <ul className="mb-6 mt-1 divide-y divide-coal/15">
                <li className="flex justify-between gap-4 py-2"><span>Asistir (cada evento tiene su valor)</span><b>10 a 100</b></li>
                <li className="flex justify-between gap-4 py-2"><span>Escanear 30 minutos antes o más, para orar</span><b>15</b></li>
                <li className="flex justify-between gap-4 py-2"><span>{REASON_LABEL.STREAK}</span><b>{STREAK_STAMS}</b></li>
              </ul>
              <h3 className="font-bold">Los da el equipo</h3>
              <ul className="mt-1 divide-y divide-coal/15">
                {Object.entries(MANUAL_BONUS).map(([r, n]) => (
                  <li key={r} className="flex justify-between gap-4 py-2"><span>{REASON_LABEL[r as keyof typeof MANUAL_BONUS]}</span><b>{n}</b></li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="st-title mb-5 text-4xl">Tienda</h2>
              <ul className="divide-y divide-coal/15">
                {rewards.map((r) => (
                  <li key={r.id} className="flex justify-between gap-4 py-2">
                    <span>{r.title}</span>
                    <span className="st-title flex shrink-0 items-center gap-1.5 text-lg"><Coin /> {r.cost}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}

export default function EquipoPage() {
  return (
    <Suspense fallback={<Loading label="Cargando el panel…" />}>
      <Panel />
    </Suspense>
  );
}
