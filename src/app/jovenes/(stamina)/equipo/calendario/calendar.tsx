"use client";

import { useEffect, useOptimistic, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { Check, ChevronLeft, ChevronRight, Eye, MessageSquare, X } from "lucide-react";
import type { FormState } from "@/components/stamina/form";
import { HOLIDAYS, LOGO_PROMPT, PALETTES, SERIES, TEAM_DEADLINE, TYPE_LABEL } from "@/config/stamina";
import { cn } from "@/lib/cn";
import { formatLong, formatTime, toLocalInput } from "@/lib/stamina/time";
import { Labeled, Result, control } from "../ui";
import { addLogo, addMotto, addNote, approveAll, removeLogo, removeNote, reviewEvent, saveProposal, saveRoles, voteLogo, voteMotto, votePalette } from "./actions";
import type { CalendarEvent, Logo, Member, Motto, Review } from "./page";

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const TONE: Partial<Record<CalendarEvent["type"], string>> = {
  CULTO: "bg-coal text-bone",
  REJUV: "bg-coin text-coal",
  AYUNO: "bg-bone-deep text-coal",
  CHECKPOINT: "bg-rust text-white",
};
const tone = (e: CalendarEvent) => TONE[e.type] ?? "bg-blaze text-coal";
const button = "min-h-11 cursor-pointer border-2 border-coal px-4 font-semibold disabled:cursor-wait disabled:opacity-60";

const quiet = "min-h-11 cursor-pointer px-2 font-semibold underline underline-offset-4";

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
      <Labeled label="Nota o cómo se hace" className="sm:col-span-2">
        <textarea className={cn(control, "min-h-20 py-2")} name="note" maxLength={500} defaultValue={e?.note ?? ""} />
      </Labeled>
    </SaveForm>
  );
}

const ROLES = [
  ["preacher", "Predica"],
  ["host", "Dirige"],
  ["worship", "Alabanza"],
  ["cleaning", "Aseo"],
] as const;

/** En cultos y ReJuv se ve también lo que falta por asignar. */
const needsRoles = (e: CalendarEvent) => e.type === "CULTO" || e.type === "REJUV";
const lacksRoles = (e: CalendarEvent) => needsRoles(e) && (!e.preacher || !e.host);

function RolesForm({ e, team, done }: { e: CalendarEvent; team: Member[]; done: () => void }) {
  const [version] = useState(e.updatedAt.toISOString());
  return (
    <SaveForm save={saveRoles} done={done}>
      <input type="hidden" name="id" value={e.id} />
      <input type="hidden" name="version" value={version} />
      {ROLES.map(([key, label]) => (
        <Labeled key={key} label={label}>
          <input className={control} name={key} maxLength={120} defaultValue={e[key] ?? ""} placeholder="Nombre o nombres" list="equipo-nombres" />
        </Labeled>
      ))}
      <datalist id="equipo-nombres">
        {team.map((t) => (
          <option key={t.id} value={t.name} />
        ))}
      </datalist>
    </SaveForm>
  );
}

type Vote = (vote: Review["vote"] | null, note?: string) => Promise<FormState>;

type DetailProps = {
  e: CalendarEvent;
  me: string;
  team: Member[];
  reviews: Review[];
  name: (id: string | null) => string;
  vote: Vote;
  startWith: "roles" | null;
  allDone: boolean;
  onApproved: () => void;
  onPrev?: () => void;
  onNext?: () => void;
};

function EventDetail({ e, me, team, reviews, name, vote, startWith, allDone, onApproved, onPrev, onNext }: DetailProps) {
  const [open, setOpen] = useState<"edit" | "change" | "roles" | "note" | null>(startWith);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  const { state, pending, run } = useSave(() => {});
  const approval = useSave(onApproved);
  const removal = useSave(() => {});
  const close = () => setOpen(null);
  const mine = reviews.find((r) => r.teamId === me);
  const ok = reviews.filter((r) => r.vote === "OK");
  const stale = isStale(e, mine, me);
  const people = [
    ...ROLES.map(([key, label]) => [label, e[key] ?? (needsRoles(e) ? "por definir" : null)]),
    ["Responsable", e.lead],
    ["Lugar", e.place],
  ].filter(([, v]) => v);
  const end = lastDay(e);

  return (
    <>
    <div className="flex min-h-0 grow flex-col gap-3 overflow-y-auto overscroll-contain p-5 wrap-anywhere">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold">
        <span className={cn("px-2 py-0.5 text-sm font-bold", tone(e))}>{e.type === "CULTO" ? (e.format ?? "Culto") : TYPE_LABEL[e.type]}</span>
        <span className="first-letter:uppercase">
          {formatLong(e.startsAt)}
          {end !== dayOf(e.startsAt) && ` al ${formatLong(e.endsAt)}`}, {formatTime(e.startsAt)}
          {!e.timeConfirmed && " (hora por confirmar)"}
        </span>
      </p>
      <h3 ref={heading} tabIndex={-1} className="st-title text-3xl outline-none">
        {e.title}
      </h3>
      {open !== "roles" && (people.length > 0 || needsRoles(e)) && (
        <div className="bg-bone p-3">
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
            {people.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-ash">{k}</dt>
                <dd className={v === "por definir" ? "text-rust" : "font-semibold"}>{v}</dd>
              </div>
            ))}
          </dl>
          {!open && needsRoles(e) && (
            <button type="button" onClick={() => setOpen("roles")} className={cn(quiet, "-ms-2")}>
              {lacksRoles(e) ? "Poner quién predica y dirige" : "Cambiar nombres"}
            </button>
          )}
        </div>
      )}
      {open === "roles" && <RolesForm e={e} team={team} done={close} />}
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

      {e.notes.length > 0 && (
        <div>
          <h4 className="text-sm font-bold text-rust">Notas del equipo</h4>
          <ul className="space-y-1">
            {e.notes.map((n) => (
              <li key={n.id} className="whitespace-pre-line">
                <b>{n.authorId === me ? "Tú" : name(n.authorId)}:</b> {n.text}
                {n.authorId === me && (
                  <button
                    type="button"
                    disabled={removal.pending}
                    onClick={() => confirm("¿Borrar esta nota?") && removal.run(() => removeNote(n.id))}
                    className="ms-2 min-h-11 cursor-pointer text-sm font-semibold underline underline-offset-4"
                  >
                    Borrar
                  </button>
                )}
              </li>
            ))}
          </ul>
          {removal.state.error && <Result state={removal.state} />}
        </div>
      )}

      {open === "edit" && <ProposalForm e={e} done={close} />}
      {open === "note" && (
        <SaveForm save={addNote} done={close} label="Guardar nota">
          <input type="hidden" name="eventId" value={e.id} />
          <Labeled label="Nota para el equipo" className="sm:col-span-2">
            <textarea className={cn(control, "min-h-24 py-2")} name="text" maxLength={500} required autoFocus />
          </Labeled>
        </SaveForm>
      )}
      {open === "change" && (
        <SaveForm save={(f) => vote("CHANGE", String(f.get("note")))} done={close}>
          <Labeled label="¿Qué cambiarías?" className="sm:col-span-2">
            <textarea className={cn(control, "min-h-24 py-2")} name="note" maxLength={600} defaultValue={mine?.note ?? ""} placeholder="La fecha, el tema, quién lo lleva, quitarlo…" autoFocus />
          </Labeled>
        </SaveForm>
      )}
      {!open && (
        <div className="-ms-2 flex flex-wrap items-center gap-x-2">
          {(
            [
              ["roles", "Poner nombres"],
              ["note", "Agregar nota"],
              ["edit", "Editar"],
            ] as const
          )
            .filter(([form]) => form !== "roles" || !needsRoles(e))
            .map(([form, label]) => (
              <button key={form} type="button" onClick={() => setOpen(form)} className={quiet}>
                {label}
              </button>
            ))}
        </div>
      )}
      {allDone && !open && (
        <p role="status" className="bg-coin p-3 font-semibold">
          Ya revisaste todo el año. ¡Gracias!
        </p>
      )}
    </div>
    {!open && (
      <div className="grid gap-2 border-t-2 border-coal/15 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {(state.error ?? approval.state.error) && <Result state={{ error: state.error ?? approval.state.error }} />}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            aria-pressed={mine?.vote === "OK"}
            disabled={pending || approval.pending}
            onClick={() => (mine?.vote === "OK" && !stale ? run(() => vote(null)) : approval.run(() => vote("OK")))}
            className={cn(button, "min-h-13 bg-coal text-bone", mine?.vote === "OK" && "border-[#1f7a3a] bg-[#1f7a3a] text-white")}
          >
            Me sirve
          </button>
          <button type="button" aria-pressed={mine?.vote === "CHANGE"} onClick={() => setOpen("change")} className={cn(button, "min-h-13", mine?.vote === "CHANGE" && "bg-coin")}>
            Cambiaría algo
          </button>
        </div>
        <div className="flex justify-between">
          <button type="button" disabled={!onPrev} onClick={onPrev} className="flex min-h-11 cursor-pointer items-center gap-1 pe-3 font-semibold disabled:invisible">
            <ChevronLeft aria-hidden /> Anterior
          </button>
          <button type="button" disabled={!onNext} onClick={onNext} className="flex min-h-11 cursor-pointer items-center gap-1 ps-3 font-semibold disabled:invisible">
            Siguiente <ChevronRight aria-hidden />
          </button>
        </div>
      </div>
    )}
    </>
  );
}

/** Un evento a la vez, a pantalla completa en el celular. */
function EventDialog({ position, onClose, children }: { position: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, []);
  // Cerrar no debe botar lo que alguien estaba escribiendo.
  const canLeave = () => {
    const fields = ref.current?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("form input, form textarea") ?? [];
    return ![...fields].some((f) => f.value !== f.defaultValue) || confirm("Tienes algo sin guardar. ¿Cerrar de todos modos?");
  };
  return (
    <dialog
      ref={ref}
      aria-label="Revisar evento"
      onClose={onClose}
      onCancel={(ev) => !canLeave() && ev.preventDefault()}
      className="m-0 flex h-dvh max-h-none w-full max-w-none flex-col bg-white text-coal backdrop:bg-black/80 sm:m-auto sm:h-auto sm:max-h-[90dvh] sm:max-w-2xl"
    >
      <div className="flex items-center justify-between border-b-2 border-coal/15 ps-5">
        <p className="font-semibold">{position}</p>
        <button type="button" onClick={() => canLeave() && ref.current?.close()} className="flex min-h-13 cursor-pointer items-center gap-1 px-5 font-semibold">
          Cerrar <X className="size-5" aria-hidden />
        </button>
      </div>
      {children}
    </dialog>
  );
}

const weekday = new Intl.DateTimeFormat("es-CO", { weekday: "short", timeZone: "America/Bogota" });

function EventRow({ e, mine, stale, changes, onOpen }: { e: CalendarEvent; mine?: Review; stale: boolean; changes: number; onOpen: () => void }) {
  const status = !mine ? "Sin revisar" : stale ? "Cambió, revísalo" : mine.vote === "OK" ? "Me sirve" : "Cambiaría algo";
  const end = lastDay(e);
  return (
    <li>
      <button type="button" onClick={onOpen} className="grid w-full cursor-pointer grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-3 border-2 border-coal/15 bg-white p-3 text-start wrap-anywhere hover:border-coal">
        <span className={cn("grid place-items-center self-stretch py-1 text-center", tone(e))}>
          <span>
            <span className="block text-sm font-semibold capitalize">{weekday.format(e.startsAt).replace(".", "")}</span>
            <span className="st-title block text-2xl">{Number(dayOf(e.startsAt).slice(8))}</span>
          </span>
        </span>
        <span>
          <span className="block text-sm text-ash">
            {e.type === "CULTO" ? (e.format ?? "Culto") : TYPE_LABEL[e.type]}, {formatTime(e.startsAt)}
            {end !== dayOf(e.startsAt) && `, hasta el ${Number(end.slice(8))}`}
          </span>
          <b className="block text-lg leading-tight">{e.title}</b>
          {(needsRoles(e) || e.preacher || e.host) && (
            <span className="mt-1 flex flex-wrap gap-x-4 text-sm">
              {(
                [
                  ["Predica", e.preacher],
                  ["Dirige", e.host],
                ] as const
              ).map(([label, who]) => (
                <span key={label}>
                  {label}: {who ? <b>{who}</b> : <span className="text-rust">por definir</span>}
                </span>
              ))}
            </span>
          )}
          <span className={cn("mt-1 flex flex-wrap items-center gap-x-3 text-sm", mine && !stale ? "text-ash" : "font-semibold text-rust")}>
            {status}
            {changes > 0 && (
              <span className="flex items-center gap-1 text-ash">
                <MessageSquare className="size-4" aria-hidden /> {changes} por conversar
              </span>
            )}
          </span>
        </span>
        <span aria-hidden className={cn("grid size-8 place-items-center border-2", !mine || stale ? "border-coal/30" : mine.vote === "OK" ? "border-[#1f7a3a] bg-[#1f7a3a] text-white" : "border-coal bg-coin")}>
          {mine && !stale && (mine.vote === "OK" ? <Check className="size-5" /> : <MessageSquare className="size-4" />)}
        </span>
      </button>
    </li>
  );
}

/** Otra persona lo editó después de mi check. */
const isStale = (e: CalendarEvent, mine: Review | undefined, me: string) =>
  Boolean(mine && e.editedAt && e.editedById !== me && e.editedAt > mine.updatedAt);

/** Un voto por persona: se pinta al tocarlo y se puede mover o quitar. */
function useVote(me: string, team: Member[], field: "mottoId" | "paletteId" | "logoId", save: (id: string | null) => Promise<FormState>) {
  const { state, run } = useSave(() => {});
  const [mine, setMine] = useOptimistic(team.find((t) => t.id === me)?.[field] ?? null);
  const votes = (id: string) => team.filter((t) => (t.id === me ? mine : t[field]) === id);
  const best = Math.max(1, ...team.map((t) => (t.id === me ? mine : t[field])).map((id) => (id ? votes(id).length : 0)));
  const toggle = (id: string) =>
    run(() => {
      const next = mine === id ? null : id;
      setMine(next);
      return save(next);
    });
  return { state, mine, votes, best, toggle };
}

function Votes({ who, best, chosen, name }: { who: Member[]; best: number; chosen: boolean; name: (id: string | null) => string }) {
  return (
    <>
      <b className="mt-auto pt-2">
        {chosen && "Tu voto. "}
        {who.length} {who.length === 1 ? "voto" : "votos"}
        {who.length === best && ", va ganando"}
      </b>
      {who.length > 0 && <span className="text-sm">{who.map((t) => name(t.id)).join(", ")}</span>}
    </>
  );
}

function Mottos({ me, mottos, team, name }: { me: string; mottos: Motto[]; team: Member[]; name: (id: string | null) => string }) {
  const [adding, setAdding] = useState(false);
  const { state, mine, votes, best, toggle } = useVote(me, team, "mottoId", voteMotto);
  return (
    <section id="lema" className="bg-blaze text-coal">
      <div className="mx-auto max-w-6xl px-5 py-10">
        <h2 className="st-title text-4xl">¿Cuál es nuestro lema?</h2>
        <p className="mb-5 mt-2 max-w-[60ch] font-semibold">La palabra es STAMINA. Falta la frase que la acompaña. Tienes un voto y puedes cambiarlo cuando quieras.</p>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {mottos.map((o) => {
            const chosen = mine === o.id;
            return (
              <li key={o.id}>
                <button
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => toggle(o.id)}
                  className={cn("flex size-full cursor-pointer flex-col gap-1 border-4 p-4 text-start wrap-anywhere", chosen ? "border-coal bg-coin" : "border-bone bg-bone")}
                >
                  <span className="st-title text-2xl">{o.phrase}</span>
                  <span className="text-sm">{[o.verse, o.authorId && `Idea de ${name(o.authorId)}`].filter(Boolean).join(". ")}</span>
                  <Votes who={votes(o.id)} best={best} chosen={chosen} name={name} />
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

function Palettes({ me, team, name }: { me: string; team: Member[]; name: (id: string | null) => string }) {
  const { state, mine, votes, best, toggle } = useVote(me, team, "paletteId", votePalette);
  return (
    <section id="colores" className="mx-auto max-w-6xl px-5 py-10">
      <h2 className="st-title text-4xl">¿Cuáles son nuestros colores?</h2>
      <p className="mb-5 mt-2 max-w-[60ch] text-lg text-smoke">Son para las camisetas, el rollup y las redes. Tienes un voto y puedes cambiarlo cuando quieras.</p>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        {PALETTES.map((p, i) => {
          const chosen = mine === p.id;
          return (
            <li key={p.id} className={i < 3 ? "lg:col-span-2" : "lg:col-span-3"}>
              <button
                type="button"
                aria-pressed={chosen}
                onClick={() => toggle(p.id)}
                className={cn("flex size-full cursor-pointer flex-col border-4 text-start", chosen ? "border-coin bg-coin text-coal" : "border-bone bg-bone text-coal")}
              >
                <span className="grid h-36 w-full place-items-center px-6" style={{ background: p.colors[0].hex }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/brand/stamina/paletas/${p.id}.svg`} alt="" width={994} height={240} className="h-auto w-full max-w-72" />
                </span>
                <span className="grid w-full grid-cols-4">
                  {p.colors.map((c) => (
                    <span key={c.hex} className="text-center text-sm">
                      <span className="block h-10" style={{ background: c.hex }} />
                      {c.name}
                    </span>
                  ))}
                </span>
                <span className="flex grow flex-col gap-1 p-4">
                  <span className="st-title text-2xl">{p.name}</span>
                  <span>{p.idea}</span>
                  <Votes who={votes(p.id)} best={best} chosen={chosen} name={name} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {state.error && <p role="alert" className="mt-3 font-bold text-coin">{state.error}</p>}
    </section>
  );
}

/** Achica la foto a 1200 px y la pasa a JPG: pesa poco y pierde los datos de ubicación. */
async function toJpeg(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    // Un SVG sin medidas no dice su tamaño.
    const [w, h] = [img.naturalWidth || 1200, img.naturalHeight || 1200];
    const scale = Math.min(1, 1200 / Math.max(w, h));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.9, 0.75, 0.5]) {
      const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", quality));
      if (blob && blob.size < 900_000) return blob;
    }
    throw new Error("Imagen muy pesada");
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function uploadLogo(form: FormData): Promise<FormState> {
  const file = form.get("image");
  if (!(file instanceof File) || file.size === 0) return { error: "Elige la imagen de tu logo" };
  try {
    form.set("image", await toJpeg(file), "logo.jpg");
  } catch {
    return { error: "No pudimos leer esa imagen. Prueba con un PNG o un JPG." };
  }
  return addLogo(form);
}

/** El logo completo, en grande. Se cierra con el botón, con Esc o tocando afuera. */
function LogoView({ logo, onClose }: { logo: Logo; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  return (
    <dialog
      ref={ref}
      aria-label={`Logo: ${logo.title}`}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className="m-auto w-[min(56rem,calc(100vw-2rem))] max-w-none bg-bone text-coal backdrop:bg-black/80"
    >
      <div className={cn("grid place-items-center", logo.authorId ? "bg-white" : "bg-coal p-6")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo.src} alt={`Logo: ${logo.title}`} className="max-h-[70dvh] w-full object-contain" />
      </div>
      <div className="flex items-center justify-between gap-4 p-4">
        <p className="st-title text-2xl wrap-anywhere">{logo.title}</p>
        <button type="button" onClick={() => ref.current?.close()} className={cn(button, "shrink-0")}>
          Cerrar
        </button>
      </div>
    </dialog>
  );
}

function Logos({ me, logos, team, name }: { me: string; logos: Logo[]; team: Member[]; name: (id: string | null) => string }) {
  const { state, mine, votes, best, toggle } = useVote(me, team, "logoId", voteLogo);
  const [adding, setAdding] = useState(false);
  const [copied, setCopied] = useState(false);
  const [viewing, setViewing] = useState<Logo | null>(null);
  const removal = useSave(() => {});
  return (
    <section id="logos" className="bg-coal-soft">
      <div className="mx-auto max-w-6xl px-5 py-10">
        <h2 className="st-title text-4xl">¿Con qué logo nos quedamos?</h2>
        <p className="mb-5 mt-2 max-w-[60ch] text-lg text-smoke">¿Tienes otra idea? Créala con la IA que uses, descarga la imagen y súbela. Todos la pueden votar.</p>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {logos.map((l) => {
            const chosen = mine === l.id;
            return (
              <li key={l.id} className="relative flex flex-col">
                <button
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => toggle(l.id)}
                  className={cn("flex w-full grow cursor-pointer flex-col border-4 text-start text-coal", chosen ? "border-coin bg-coin" : "border-bone bg-bone")}
                >
                  <span className={cn("grid h-60 w-full grid-rows-1 place-items-center overflow-hidden", l.authorId ? "bg-white" : "bg-coal p-6")}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={l.src} alt={`Logo: ${l.title}`} loading="lazy" className="size-full object-contain" />
                  </span>
                  <span className="flex w-full grow flex-col gap-1 p-4 wrap-anywhere">
                    <span className="st-title text-2xl">{l.title}</span>
                    <span className="text-sm">{l.authorId ? `Idea de ${name(l.authorId)}` : "El de partida"}</span>
                    <Votes who={votes(l.id)} best={best} chosen={chosen} name={name} />
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={`Ver en grande: ${l.title}`}
                  onClick={() => setViewing(l)}
                  className="absolute end-3 top-3 grid size-12 cursor-pointer place-items-center border-2 border-coal bg-bone text-coal hover:bg-coin"
                >
                  <Eye className="size-6" aria-hidden />
                </button>
                {l.authorId === me && (
                  <button
                    type="button"
                    disabled={removal.pending}
                    onClick={() => confirm(`¿Quitar «${l.title}»? También se pierden sus votos.`) && removal.run(() => removeLogo(l.id))}
                    className="min-h-11 cursor-pointer self-start font-semibold underline underline-offset-4"
                  >
                    Quitar mi logo
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        {viewing && <LogoView logo={viewing} onClose={() => setViewing(null)} />}
        {(state.error ?? removal.state.error) && (
          <p role="alert" className="mt-3 font-bold text-coin">
            {state.error ?? removal.state.error}
          </p>
        )}
        <div className="mt-5">
          {adding ? (
            <div className="bg-bone p-5 text-coal">
              <SaveForm save={uploadLogo} done={() => setAdding(false)} label="Subir logo">
                <Labeled label="Nombre de tu idea">
                  <input className={control} name="title" maxLength={60} required autoFocus />
                </Labeled>
                <Labeled label="Imagen (PNG o JPG)">
                  <input className={cn(control, "py-2")} type="file" name="image" accept="image/*" required />
                </Labeled>
              </SaveForm>
            </div>
          ) : (
            <button type="button" onClick={() => setAdding(true)} className={cn(button, "border-blaze bg-blaze text-coal")}>
              Subir mi logo
            </button>
          )}
        </div>
        <details className="mt-5 max-w-[70ch]">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">Texto para pedírselo a la IA</summary>
          <p className="border-s-4 border-coin ps-4">{LOGO_PROMPT}</p>
          <button
            type="button"
            onClick={() => navigator.clipboard.writeText(LOGO_PROMPT).then(() => setCopied(true), () => {})}
            className={cn(button, "mt-3 border-bone")}
          >
            {copied ? "Copiado" : "Copiar texto"}
          </button>
        </details>
      </div>
    </section>
  );
}

export function Calendar({
  me,
  events,
  reviews: saved,
  mottos,
  team,
  logos,
}: {
  me: string;
  events: CalendarEvent[];
  reviews: Review[];
  mottos: Motto[];
  team: Member[];
  logos: Logo[];
}) {
  const [month, setMonth] = useState(0);
  const [filter, setFilter] = useState<"month" | "missing" | "roles">("month");
  // La fila se queda como estaba al abrir: revisar un evento no mueve los demás.
  const [viewing, setViewing] = useState<{ id: string; ids: string[]; roles?: boolean } | null>(null);
  const schedule = useRef<HTMLElement>(null);
  const strip = useRef<HTMLDivElement>(null);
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
  const pendingReview = events.filter(missing);
  const pendingRoles = events.filter(lacksRoles);
  const shown = filter === "missing" ? pendingReview : filter === "roles" ? pendingRoles : inMonth;
  const unseen = inMonth.filter((e) => !mineOf(e.id));
  const done = events.length - pendingReview.length;
  const series = SERIES[Math.floor(month / 3)];
  const offset = (new Date(2027, month, 1).getDay() + 6) % 7;
  const days = new Date(2027, month + 1, 0).getDate();
  const holidays = Object.entries(HOLIDAYS).filter(([d]) => Number(d.slice(5, 7)) - 1 === month);
  const visible = new Set(events.map((e) => e.id));
  const changes = events.flatMap((e) => (byEvent.get(e.id) ?? []).filter((r) => r.vote === "CHANGE").map((r) => ({ e, r })));
  const self = team.find((t) => t.id === me);

  useEffect(() => {
    const bar = strip.current;
    const chip = bar?.children[month] as HTMLElement | undefined;
    if (bar && chip) bar.scrollTo({ left: chip.offsetLeft - (bar.clientWidth - chip.clientWidth) / 2, behavior: "smooth" });
  }, [month]);

  const toTop = () => {
    if (schedule.current && schedule.current.getBoundingClientRect().top < 0) schedule.current.scrollIntoView();
  };
  const pickMonth = (m: number) => {
    setMonth(m);
    setFilter("month");
    toTop();
  };
  const allIds = events.map((e) => e.id);
  const open = (e: CalendarEvent, ids = allIds, roles = false) => {
    if (filter === "month") setMonth(monthOf(e));
    setViewing({ id: e.id, ids, roles });
  };

  const current = viewing && events.find((e) => e.id === viewing.id);
  const queue = viewing ? viewing.ids.flatMap((id) => events.find((e) => e.id === id) ?? []) : [];
  const at = queue.findIndex((e) => e.id === viewing?.id);
  const show = (e: CalendarEvent | undefined) => (e && viewing ? () => open(e, viewing.ids, viewing.roles) : undefined);

  const row = (e: CalendarEvent) => (
    <EventRow
      key={e.id}
      e={e}
      mine={mineOf(e.id)}
      stale={isStale(e, mineOf(e.id), me)}
      changes={(byEvent.get(e.id) ?? []).filter((r) => r.vote === "CHANGE").length}
      onOpen={() => open(e, filter === "month" ? allIds : shown.map((x) => x.id), filter === "roles")}
    />
  );

  return (
    <>
      <section className="mx-auto max-w-6xl px-5 pb-8 pt-4">
        <h1 className="st-title text-4xl sm:text-6xl">Calendario STAMINA 2027</h1>
        <p className="mt-2 max-w-[62ch] text-lg text-smoke">
          Mira cada evento y marca <b className="text-bone">Me sirve</b> o <b className="text-bone">Cambiaría algo</b>. Tienes hasta el{" "}
          <b className="text-coin">{TEAM_DEADLINE}</b>.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
          {pendingReview.length > 0 && (
            <button type="button" onClick={() => open(pendingReview[0])} className="min-h-13 cursor-pointer bg-blaze px-6 text-lg font-bold text-coal hover:bg-coin">
              {done === 0 ? "Empezar a revisar" : "Seguir revisando"}
            </button>
          )}
          <p role="status" className="font-semibold">
            {pendingReview.length === 0 && done > 0 ? "Ya revisaste todo el año. ¡Gracias!" : `Vas en ${done} de ${events.length}. Se guarda solo.`}
          </p>
        </div>
        <nav aria-label="Votaciones" className="mt-4 flex flex-wrap items-center gap-x-5">
          <span className="text-smoke">También vota:</span>
          {(
            [
              ["#lema", "Lema", self?.mottoId],
              ["#colores", "Colores", self?.paletteId],
              ["#logos", "Logo", self?.logoId],
            ] as const
          ).map(([href, label, voted]) => (
            <a key={href} href={href} className="flex min-h-11 items-center gap-1 font-semibold underline underline-offset-4 hover:text-coin">
              {label}
              {voted && <Check className="size-5 text-coin" aria-label="ya votaste" />}
            </a>
          ))}
        </nav>
      </section>

      <main ref={schedule} className="bg-bone text-coal">
        <div className="sticky top-0 z-10 bg-coal text-bone">
          <div ref={strip} role="group" aria-label="Meses" className="relative mx-auto flex max-w-6xl gap-1.5 overflow-x-auto px-5 py-2 [scrollbar-width:none]">
            {MONTHS.map((m, i) => {
              const list = events.filter((e) => monthOf(e) === i);
              const seen = list.filter((e) => !missing(e)).length;
              const full = list.length > 0 && seen === list.length;
              const active = filter === "month" && i === month;
              return (
                <button
                  key={m}
                  type="button"
                  aria-pressed={active}
                  aria-label={`${m}: revisaste ${seen} de ${list.length}`}
                  onClick={() => pickMonth(i)}
                  className={cn("relative grid min-h-14 min-w-16 flex-1 cursor-pointer place-content-center overflow-hidden bg-coal-soft text-center", full && "text-coal", active && "outline-4 -outline-offset-4 outline-bone")}
                >
                  <span className={cn("absolute inset-x-0 bottom-0", full ? "bg-coin" : "bg-rust")} style={{ height: `${list.length ? (seen / list.length) * 100 : 0}%` }} />
                  <span className="st-title relative">{m.slice(0, 3)}</span>
                  <span className="relative text-sm font-semibold">
                    {seen}/{list.length}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-5 py-6">
          <div role="group" aria-label="Qué eventos ver" className="mb-6 flex flex-wrap gap-2">
            {(
              [
                ["month", "Por mes"],
                ["missing", `Me faltan (${pendingReview.length})`],
                ["roles", `Sin quién predique o dirija (${pendingRoles.length})`],
              ] as const
            ).map(([value, label]) => (
              <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)} className={cn(button, "text-start", filter === value && "bg-coal text-bone")}>
                {label}
              </button>
            ))}
          </div>

          <div className={cn("grid items-start gap-8", filter === "month" && "lg:grid-cols-[minmax(0,1fr)_22rem]")}>
            <div>
              {filter === "month" ? (
                <>
                  <h2 className="st-title text-4xl">{MONTHS[month]} 2027</h2>
                  <p className="mb-4 text-ash">
                    Serie: {series.name}
                    {holidays.length > 0 && `. Festivos: ${holidays.map(([d, n]) => `${Number(d.slice(8))} (${n})`).join(", ")}`}
                  </p>
                  {inMonth.length === 0 && <p className="py-8 text-ash">No hay eventos en este mes.</p>}
                  <ul className="grid gap-2">{inMonth.map(row)}</ul>
                </>
              ) : (
                <>
                  {shown.length === 0 && <p className="py-8 text-lg">{filter === "missing" ? "No te falta nada por revisar. ¡Gracias!" : "Todos los cultos ya tienen quién predica y quién dirige."}</p>}
                  <div className="grid gap-6">
                    {MONTHS.map((m, i) => {
                      const list = shown.filter((e) => monthOf(e) === i);
                      return (
                        list.length > 0 && (
                          <section key={m}>
                            <h2 className="st-title mb-2 text-2xl">{m}</h2>
                            <ul className="grid gap-2">{list.map(row)}</ul>
                          </section>
                        )
                      );
                    })}
                  </div>
                </>
              )}

              {filter === "month" && (
                <>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => setAdding(true)} className={button}>
                      Agregar evento
                    </button>
                    {unseen.length > 0 && (
                      <button type="button" disabled={all.pending} onClick={() => all.run(() => approveAll(unseen.map((e) => e.id)))} className={button}>
                        Todo el mes me sirve
                      </button>
                    )}
                    {all.state.error && <Result state={all.state} />}
                  </div>
                  {adding && (
                    <div className="mt-4 border-2 border-coal bg-white p-5">
                      <h3 className="st-title mb-4 text-2xl">Evento nuevo</h3>
                      <ProposalForm key={month} month={month} done={() => setAdding(false)} />
                    </div>
                  )}
                  <div className="mt-6 flex justify-between font-semibold">
                    <button type="button" disabled={month === 0} onClick={() => pickMonth(month - 1)} className="flex min-h-11 cursor-pointer items-center gap-1 capitalize disabled:invisible">
                      <ChevronLeft aria-hidden /> {MONTHS[month - 1]}
                    </button>
                    <button type="button" disabled={month === 11} onClick={() => pickMonth(month + 1)} className="flex min-h-11 cursor-pointer items-center gap-1 capitalize disabled:invisible">
                      {MONTHS[month + 1]} <ChevronRight aria-hidden />
                    </button>
                  </div>
                </>
              )}
            </div>

            {filter === "month" && (
              <div className="sticky top-24 hidden grid-cols-7 gap-1 border-2 border-coal/15 bg-white p-3 lg:grid">
                {["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"].map((d) => (
                  <b key={d} className="py-1 text-center text-sm">
                    {d}
                  </b>
                ))}
                {Array.from({ length: offset }, (_, i) => (
                  <span key={`v${i}`} />
                ))}
                {Array.from({ length: days }, (_, i) => {
                  const day = `2027-${String(month + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`;
                  const e = events.find((x) => dayOf(x.startsAt) <= day && lastDay(x) >= day);
                  return e ? (
                    <button key={day} type="button" title={e.title} aria-label={`${i + 1}: ${e.title}`} onClick={() => open(e)} className={cn("min-h-11 cursor-pointer font-bold outline-offset-2 hover:outline-2", tone(e))}>
                      {i + 1}
                    </button>
                  ) : (
                    <span key={day} title={HOLIDAYS[day]} className={cn("grid min-h-11 place-items-center", HOLIDAYS[day] ? "font-semibold text-rust" : "text-ash")}>
                      {i + 1}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

      {viewing && current && (
        <EventDialog position={`${at + 1} de ${queue.length}`} onClose={() => setViewing(null)}>
          <EventDetail
            key={current.id}
            e={current}
            me={me}
            team={team}
            name={name}
            reviews={byEvent.get(current.id) ?? []}
            startWith={viewing.roles && lacksRoles(current) ? "roles" : null}
            allDone={pendingReview.length === 0}
            onPrev={show(queue[at - 1])}
            onNext={show(queue[at + 1])}
            onApproved={() => {
              const rest = [...queue.slice(at + 1), ...queue.slice(0, at)];
              show(rest.find(missing))?.();
            }}
            vote={(v, note = "") => {
              setMine({ eventId: current.id, vote: v, note });
              return reviewEvent(current.id, v, note);
            }}
          />
        </EventDialog>
      )}

      <Mottos me={me} mottos={mottos} team={team} name={name} />
      <Palettes me={me} team={team} name={name} />
      <Logos me={me} logos={logos} team={team} name={name} />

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
                      {(!t.mottoId || !t.paletteId || !t.logoId) && (
                        <span className="text-sm text-ash">
                          Le falta votar: {[!t.mottoId && "lema", !t.paletteId && "colores", !t.logoId && "logo"].filter(Boolean).join(", ")}
                        </span>
                      )}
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
                    <button type="button" onClick={() => open(e)} className="w-full cursor-pointer py-3 text-start wrap-anywhere">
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
    </>
  );
}
