"use client";

import { useOptimistic, useState, useTransition, type FormEvent, type ReactNode } from "react";
import type { FormState } from "@/components/stamina/form";
import { HOLIDAYS, SERIES, TYPE_LABEL } from "@/config/stamina";
import { cn } from "@/lib/cn";
import { formatLong, formatTime, toLocalInput } from "@/lib/stamina/time";
import { Labeled, Result, control } from "../ui";
import { addMotto, approveAll, reviewEvent, saveProposal, voteMotto } from "./actions";
import type { CalendarEvent, Member, Motto, Review } from "./page";

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const TONE: Partial<Record<CalendarEvent["type"], string>> = {
  CULTO: "bg-coal text-bone",
  REJUV: "bg-coin text-coal",
  AYUNO: "bg-bone-deep text-coal",
  CHECKPOINT: "bg-rust text-white",
};
const tone = (e: CalendarEvent) => TONE[e.type] ?? "bg-blaze text-coal";
const button = "min-h-11 cursor-pointer border-2 border-coal px-4 font-semibold disabled:cursor-wait disabled:opacity-60";

const dayOf = (d: Date) => toLocalInput(d).slice(0, 10);
const monthOf = (e: CalendarEvent) => Number(dayOf(e.startsAt).slice(5, 7)) - 1;
/** Una vigilia que acaba de madrugada cuenta en el día en que empezó. */
const lastDay = (e: CalendarEvent) => {
  const end = dayOf(new Date(e.endsAt.getTime() - 6 * 3_600_000));
  return end > dayOf(e.startsAt) ? end : dayOf(e.startsAt);
};

/** Envía sin vaciar los campos: si algo falla, lo escrito sigue ahí. */
function useSave(done: () => void) {
  const [state, setState] = useState<FormState>({});
  const [pending, start] = useTransition();
  const run = (save: () => Promise<FormState>) =>
    start(async () => {
      let result: FormState;
      try {
        result = await save();
      } catch {
        result = { error: "No se guardó. Revisa tu internet e inténtalo otra vez." };
      }
      setState(result);
      if (result.ok) done();
    });
  return { state, pending, run };
}

function SaveForm({ save, done, children, label = "Guardar" }: { save: (f: FormData) => Promise<FormState>; done: () => void; children: ReactNode; label?: string }) {
  const { state, pending, run } = useSave(done);
  const submit = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const data = new FormData(ev.currentTarget);
    run(() => save(data));
  };
  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      {children}
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button disabled={pending} className={cn(button, "bg-coal text-bone")}>
          {pending ? "Guardando…" : label}
        </button>
        <button type="button" onClick={done} className={button}>
          Cancelar
        </button>
        <Result state={state} />
      </div>
    </form>
  );
}

function ProposalForm({ e, month = 0, done }: { e?: CalendarEvent; month?: number; done: () => void }) {
  // La versión es la que se abrió, no la que llegue después con el refresco.
  const [version] = useState(e?.updatedAt.toISOString());
  const day = `2027-${String(month + 1).padStart(2, "0")}-01`;
  return (
    <SaveForm save={saveProposal} done={done}>
      {e && <input type="hidden" name="id" value={e.id} />}
      {version && <input type="hidden" name="version" value={version} />}
      <Labeled label="Nombre" className="sm:col-span-2">
        <input className={control} name="title" maxLength={120} defaultValue={e?.title} required />
      </Labeled>
      <Labeled label="Empieza">
        <input className={control} type="datetime-local" name="startsAt" min="2027-01-01T00:00" max="2027-12-31T23:59" defaultValue={e ? toLocalInput(e.startsAt) : `${day}T19:00`} required />
      </Labeled>
      <Labeled label="Termina">
        <input className={control} type="datetime-local" name="endsAt" min="2027-01-01T00:00" max="2027-12-31T23:59" defaultValue={e ? toLocalInput(e.endsAt) : `${day}T21:00`} required />
      </Labeled>
      <Labeled label="Tipo">
        <select className={control} name="type" defaultValue={e?.type ?? "CULTO"}>
          {Object.entries(TYPE_LABEL).map(([v, t]) => (
            <option key={v} value={v}>
              {t}
            </option>
          ))}
        </select>
      </Labeled>
      <label className="flex min-h-11 items-center gap-2 self-end font-semibold">
        <input type="checkbox" name="timeConfirmed" defaultChecked={e?.timeConfirmed} className="size-5 accent-blaze" /> La hora ya es segura
      </label>
      <Labeled label="Tema" className="sm:col-span-2">
        <input className={control} name="theme" maxLength={160} defaultValue={e?.theme ?? ""} />
      </Labeled>
      <Labeled label="Qué queremos lograr" className="sm:col-span-2">
        <textarea className={cn(control, "min-h-24 py-2")} name="goal" maxLength={600} defaultValue={e?.goal ?? ""} />
      </Labeled>
      <Labeled label="Responsable">
        <input className={control} name="lead" maxLength={120} defaultValue={e?.lead ?? ""} />
      </Labeled>
      <Labeled label="Lugar">
        <input className={control} name="place" maxLength={120} defaultValue={e?.place ?? ""} />
      </Labeled>
      <Labeled label="Predica">
        <input className={control} name="preacher" maxLength={120} defaultValue={e?.preacher ?? ""} />
      </Labeled>
      <Labeled label="Alabanza">
        <input className={control} name="worship" maxLength={120} defaultValue={e?.worship ?? ""} />
      </Labeled>
      <Labeled label="Nota o cómo se hace" className="sm:col-span-2">
        <textarea className={cn(control, "min-h-20 py-2")} name="note" maxLength={500} defaultValue={e?.note ?? ""} />
      </Labeled>
    </SaveForm>
  );
}

type Vote = (vote: Review["vote"] | null, note?: string) => Promise<FormState>;

function EventCard({ e, me, reviews, name, vote }: { e: CalendarEvent; me: string; reviews: Review[]; name: (id: string | null) => string; vote: Vote }) {
  const [open, setOpen] = useState<"edit" | "change" | null>(null);
  const { state, pending, run } = useSave(() => {});
  const close = () => setOpen(null);
  const mine = reviews.find((r) => r.teamId === me);
  const ok = reviews.filter((r) => r.vote === "OK");
  const stale = isStale(e, mine, me);
  const people = [
    ["Responsable", e.lead],
    ["Lugar", e.place],
    ["Predica", e.preacher],
    ["Alabanza", e.worship],
  ].filter(([, v]) => v);
  const end = lastDay(e);

  return (
    <li id={e.id} className="flex scroll-mt-4 flex-col gap-3 border-2 border-coal/15 bg-white p-5 wrap-anywhere target:border-blaze">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold">
        <span className={cn("px-2 py-0.5 text-sm font-bold", tone(e))}>{e.type === "CULTO" ? (e.format ?? "Culto") : TYPE_LABEL[e.type]}</span>
        <span className="first-letter:uppercase">
          {formatLong(e.startsAt)}
          {end !== dayOf(e.startsAt) && ` al ${formatLong(e.endsAt)}`}, {formatTime(e.startsAt)}
          {!e.timeConfirmed && " (hora por confirmar)"}
        </span>
      </p>
      <h3 className="st-title text-2xl">{e.title}</h3>
      {e.titleMeaning && <p className="font-semibold">{e.titleMeaning}</p>}
      {e.theme && <p>{e.theme}</p>}
      {e.goal && (
        <div className="border-y-2 border-coal/15 py-2">
          <h4 className="text-sm font-bold text-rust">Qué queremos lograr</h4>
          <p>{e.goal}</p>
        </div>
      )}
      {e.note && <p className="text-ash">{e.note}</p>}
      {e.verse && e.verseUrl && (
        <a href={e.verseUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-rust underline underline-offset-2">
          {e.verse}
        </a>
      )}
      {people.length > 0 && (
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
          {people.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-ash">{k}</dt>
              <dd className="font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {e.editedAt && (
        <p className="text-sm font-semibold text-rust">
          {e.id.startsWith("nuevo-") ? "Agregado" : "Editado"} por {name(e.editedById)}.{stale && " Cambió después de que lo revisaste: dale otra mirada."}
        </p>
      )}
      {reviews.length > 0 && (
        <ul className="space-y-1">
          {ok.length > 0 && <li>Le sirve a {ok.map((r) => name(r.teamId)).join(", ")}</li>}
          {reviews
            .filter((r) => r.vote === "CHANGE")
            .map((r) => (
              <li key={r.teamId} className="border-s-4 border-coin ps-3">
                <b>{r.teamId === me ? "Tú" : name(r.teamId)}:</b> {r.note ?? "cambiaría algo"}
              </li>
            ))}
        </ul>
      )}

      {open === "edit" && <ProposalForm e={e} done={close} />}
      {open === "change" && (
        <SaveForm save={(f) => vote("CHANGE", String(f.get("note")))} done={close}>
          <Labeled label="¿Qué cambiarías?" className="sm:col-span-2">
            <textarea className={cn(control, "min-h-24 py-2")} name="note" maxLength={600} defaultValue={mine?.note ?? ""} placeholder="La fecha, el tema, quién lo lleva, quitarlo…" autoFocus />
          </Labeled>
        </SaveForm>
      )}
      {!open && (
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            aria-pressed={mine?.vote === "OK"}
            disabled={pending}
            onClick={() => run(() => vote(mine?.vote === "OK" && !stale ? null : "OK"))}
            className={cn(button, mine?.vote === "OK" && "border-[#1f7a3a] bg-[#1f7a3a] text-white")}
          >
            Me sirve
          </button>
          <button type="button" aria-pressed={mine?.vote === "CHANGE"} onClick={() => setOpen("change")} className={cn(button, mine?.vote === "CHANGE" && "bg-coin")}>
            Cambiaría algo
          </button>
          <button type="button" onClick={() => setOpen("edit")} className="min-h-11 cursor-pointer px-2 font-semibold underline underline-offset-4">
            Editar
          </button>
          {state.error && <Result state={state} />}
        </div>
      )}
    </li>
  );
}

/** Otra persona lo editó después de mi check. */
const isStale = (e: CalendarEvent, mine: Review | undefined, me: string) =>
  Boolean(mine && e.editedAt && e.editedById !== me && e.editedAt > mine.updatedAt);

function Mottos({ me, mottos, team, name }: { me: string; mottos: Motto[]; team: Member[]; name: (id: string | null) => string }) {
  const [adding, setAdding] = useState(false);
  const { state, run } = useSave(() => {});
  const [myVote, setMyVote] = useOptimistic(team.find((t) => t.id === me)?.mottoId ?? null);
  const votes = (id: string) => team.filter((t) => (t.id === me ? myVote : t.mottoId) === id);
  const top = Math.max(1, ...mottos.map((o) => votes(o.id).length));
  return (
    <section className="bg-blaze text-coal">
      <div className="mx-auto max-w-6xl px-5 py-10">
        <h2 className="st-title text-4xl">¿Cuál es nuestro lema?</h2>
        <p className="mb-5 mt-2 max-w-[60ch] font-semibold">La palabra es STAMINA. Falta la frase que la acompaña. Tienes un voto y puedes cambiarlo cuando quieras.</p>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {mottos.map((o) => {
            const who = votes(o.id);
            const chosen = myVote === o.id;
            return (
              <li key={o.id}>
                <button
                  type="button"
                  aria-pressed={chosen}
                  onClick={() =>
                    run(() => {
                      setMyVote(chosen ? null : o.id);
                      return voteMotto(chosen ? null : o.id);
                    })
                  }
                  className={cn("flex size-full cursor-pointer flex-col gap-1 border-4 p-4 text-start wrap-anywhere", chosen ? "border-coal bg-coin" : "border-bone bg-bone")}
                >
                  <span className="st-title text-2xl">{o.phrase}</span>
                  <span className="text-sm">{[o.verse, o.authorId && `Idea de ${name(o.authorId)}`].filter(Boolean).join(". ")}</span>
                  <b className="mt-auto pt-2">
                    {who.length} {who.length === 1 ? "voto" : "votos"}
                    {who.length === top && ", va ganando"}
                  </b>
                  {who.length > 0 && <span className="text-sm">{who.map((t) => name(t.id)).join(", ")}</span>}
                </button>
              </li>
            );
          })}
        </ul>
        {state.error && <p role="alert" className="mt-3 font-bold">{state.error}</p>}
        <div className="mt-4">
          {adding ? (
            <div className="bg-bone p-5">
              <SaveForm save={addMotto} done={() => setAdding(false)} label="Agregar frase">
                <Labeled label="Frase">
                  <input className={control} name="phrase" maxLength={80} required autoFocus />
                </Labeled>
                <Labeled label="Versículo (opcional)">
                  <input className={control} name="verse" maxLength={60} />
                </Labeled>
              </SaveForm>
            </div>
          ) : (
            <button type="button" onClick={() => setAdding(true)} className={button}>
              Proponer otra frase
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

export function Calendar({ me, events, reviews: saved, mottos, team }: { me: string; events: CalendarEvent[]; reviews: Review[]; mottos: Motto[]; team: Member[] }) {
  const [month, setMonth] = useState(0);
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [adding, setAdding] = useState(false);
  const all = useSave(() => {});
  // El check se pinta al tocarlo; si el servidor falla, vuelve a como estaba.
  const [reviews, setMine] = useOptimistic(saved, (list, r: { eventId: string; vote: Review["vote"] | null; note: string }) => [
    ...list.filter((x) => x.teamId !== me || x.eventId !== r.eventId),
    ...(r.vote ? [{ teamId: me, eventId: r.eventId, vote: r.vote, note: r.note || null, updatedAt: new Date() }] : []),
  ]);

  const names = new Map(team.map((t) => [t.id, t.name]));
  const name = (id: string | null) => (id === me ? "ti" : ((id && names.get(id)) ?? "el equipo"));
  const byEvent = Map.groupBy(reviews, (r) => r.eventId);
  const mineOf = (id: string) => byEvent.get(id)?.find((r) => r.teamId === me);
  const missing = (e: CalendarEvent) => !mineOf(e.id) || isStale(e, mineOf(e.id), me);

  const inMonth = events.filter((e) => monthOf(e) === month);
  const shown = onlyMissing ? inMonth.filter(missing) : inMonth;
  const unseen = inMonth.filter((e) => !mineOf(e.id));
  const done = events.filter((e) => mineOf(e.id)).length;
  const series = SERIES[Math.floor(month / 3)];
  const offset = (new Date(2027, month, 1).getDay() + 6) % 7;
  const days = new Date(2027, month + 1, 0).getDate();
  const visible = new Set(events.map((e) => e.id));
  const changes = events.flatMap((e) => (byEvent.get(e.id) ?? []).filter((r) => r.vote === "CHANGE").map((r) => ({ e, r })));

  const go = (e: CalendarEvent) => {
    setMonth(monthOf(e));
    setOnlyMissing(false);
    requestAnimationFrame(() => document.getElementById(e.id)?.scrollIntoView({ block: "center" }));
  };

  return (
    <>
      <section className="mx-auto max-w-6xl px-5 pb-10 pt-6">
        <h1 className="st-title text-4xl sm:text-6xl">Calendario STAMINA 2027</h1>
        <p className="mt-3 max-w-[62ch] text-lg text-smoke">
          <b className="text-bone">STAMINA</b> significa resistencia: el aguante para seguir firmes hasta el final. Esta es la propuesta del año. Lee qué
          queremos lograr con cada evento y marca <b className="text-bone">Me sirve</b> o <b className="text-bone">Cambiaría algo</b>.
        </p>
        <div className="mt-6 flex items-center">
          <div className="grid flex-1 grid-cols-4 gap-1.5 border-4 border-bone p-1.5 lg:grid-cols-12">
            {MONTHS.map((m, i) => {
              const list = events.filter((e) => monthOf(e) === i);
              const seen = list.filter((e) => mineOf(e.id)).length;
              const full = list.length > 0 && seen === list.length;
              return (
                <button
                  key={m}
                  type="button"
                  aria-pressed={i === month}
                  aria-label={`${m}: revisaste ${seen} de ${list.length}`}
                  onClick={() => setMonth(i)}
                  className={cn("relative grid min-h-16 cursor-pointer place-content-center overflow-hidden bg-coal-soft text-center", full && "text-coal", i === month && "outline-4 -outline-offset-4 outline-bone")}
                >
                  <span className={cn("absolute inset-x-0 bottom-0", full ? "bg-coin" : "bg-rust")} style={{ height: `${list.length ? (seen / list.length) * 100 : 0}%` }} />
                  <span className="st-title relative text-lg">{m.slice(0, 3)}</span>
                  <span className="relative text-sm font-semibold">
                    {seen}/{list.length}
                  </span>
                </button>
              );
            })}
          </div>
          <span className="h-11 w-2.5 shrink-0 bg-bone" />
        </div>
        <p role="status" className="mt-4 font-semibold">
          {done === events.length && done > 0 ? "Ya revisaste todo el año. ¡Gracias!" : `Has revisado ${done} de ${events.length}. Se guarda solo cada vez que marcas.`}
        </p>
      </section>

      <Mottos me={me} mottos={mottos} team={team} name={name} />

      <main className="bg-bone text-coal">
        <div className="mx-auto max-w-6xl px-5 py-10">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="st-title text-4xl">{MONTHS[month]} 2027</h2>
              <p className="text-ash">Serie: {series.name}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" aria-pressed={onlyMissing} onClick={() => setOnlyMissing(!onlyMissing)} className={cn(button, onlyMissing && "bg-coin")}>
                Solo lo que me falta
              </button>
              {unseen.length > 0 && (
                <button type="button" disabled={all.pending} onClick={() => all.run(() => approveAll(unseen.map((e) => e.id)))} className={button}>
                  Todo el mes me sirve
                </button>
              )}
              <button type="button" onClick={() => setAdding(true)} className={cn(button, "border-blaze bg-blaze")}>
                Agregar evento
              </button>
              {all.state.error && <Result state={all.state} />}
            </div>
          </div>

          {adding && (
            <div className="mb-6 border-2 border-coal bg-white p-5">
              <h3 className="st-title mb-4 text-2xl">Evento nuevo</h3>
              <ProposalForm key={month} month={month} done={() => setAdding(false)} />
            </div>
          )}

          <div className="grid grid-cols-7 gap-0.5 border-2 border-bone-deep bg-bone-deep">
            {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => (
              <b key={d} className="bg-bone py-1.5 text-center text-sm">
                {d}
              </b>
            ))}
            {Array.from({ length: Math.ceil((offset + days) / 7) * 7 }, (_, i) => {
              const n = i - offset + 1;
              if (n < 1 || n > days) return <span key={i} className="bg-bone" />;
              const day = `2027-${String(month + 1).padStart(2, "0")}-${String(n).padStart(2, "0")}`;
              const holiday = HOLIDAYS[day];
              return (
                <div key={i} className="min-h-15 min-w-0 bg-white p-1 sm:min-h-24 sm:p-1.5">
                  <span className={cn("block text-center text-sm font-semibold sm:text-start", holiday ? "text-rust" : "text-ash")}>
                    {n} {holiday && <span className="hidden font-normal sm:inline">{holiday}</span>}
                  </span>
                  {events
                    .filter((e) => dayOf(e.startsAt) <= day && lastDay(e) >= day)
                    .map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        aria-label={`${e.title}, día ${n}`}
                        onClick={() => go(e)}
                        className={cn("mt-1 block min-h-7 w-full cursor-pointer text-start text-sm leading-tight font-semibold sm:p-1.5", tone(e))}
                      >
                        <span className="hidden sm:line-clamp-3">{e.title}</span>
                      </button>
                    ))}
                </div>
              );
            })}
          </div>

          {shown.length === 0 && <p className="py-8 text-ash">{onlyMissing ? "No te falta nada en este mes." : "No hay eventos en este mes."}</p>}
          <ul className="mt-6 grid gap-5 lg:grid-cols-2">
            {shown.map((e) => (
              <EventCard
                key={e.id}
                e={e}
                me={me}
                name={name}
                reviews={byEvent.get(e.id) ?? []}
                vote={(v, note = "") => {
                  setMine({ eventId: e.id, vote: v, note });
                  return reviewEvent(e.id, v, note);
                }}
              />
            ))}
          </ul>
        </div>

        <section className="bg-bone-deep">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 md:grid-cols-2">
            <div>
              <h2 className="st-title mb-4 text-3xl">Cómo va el equipo</h2>
              <ul className="space-y-4">
                {team.map((t) => {
                  const n = reviews.filter((r) => r.teamId === t.id && visible.has(r.eventId)).length;
                  return (
                    <li key={t.id}>
                      <span className="flex justify-between gap-3 font-semibold">
                        <span>{t.name}</span>
                        <span className="shrink-0">
                          {n} de {events.length}
                        </span>
                      </span>
                      <span className="mt-1 block h-4 bg-white">
                        <span className="block h-full bg-blaze" style={{ width: `${(n / Math.max(1, events.length)) * 100}%` }} />
                      </span>
                      {!t.mottoId && <span className="text-sm text-ash">Falta su voto por el lema</span>}
                    </li>
                  );
                })}
              </ul>
            </div>
            <div>
              <h2 className="st-title mb-4 text-3xl">Por conversar</h2>
              {changes.length === 0 && <p className="text-ash">Nadie ha pedido cambios. Lo que alguien quiera cambiar queda anotado aquí.</p>}
              <ul className="divide-y divide-coal/15">
                {changes.map(({ e, r }) => (
                  <li key={e.id + r.teamId}>
                    <button type="button" onClick={() => go(e)} className="w-full cursor-pointer py-3 text-start wrap-anywhere">
                      <b className="block">
                        {e.title} · {formatLong(e.startsAt)}
                      </b>
                      {r.teamId === me ? "Tú" : name(r.teamId)}: {r.note ?? "cambiaría algo"}
                    </button>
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
