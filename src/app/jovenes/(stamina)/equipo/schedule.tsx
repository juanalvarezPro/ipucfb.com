"use client";

import { useActionState, useMemo, useState } from "react";
import { Coin } from "@/components/stamina/brand";
import { SERIES, STATUS_LABEL, TYPE_LABEL } from "@/config/stamina";
import { cn } from "@/lib/cn";
import { formatDay, formatMonth, formatTime, toLocalInput } from "@/lib/stamina/time";
import type { PanelEvent } from "@/lib/stamina/panel";
import { saveEvent } from "./actions";
import { Action, Chips, Labeled, Result, control } from "./ui";

type Filter = "todo" | "cultos" | "especiales" | "ayunos" | "rejuv" | "confirmar";
const FILTERS: [Filter, string][] = [
  ["todo", "Todo"],
  ["cultos", "Cultos"],
  ["especiales", "Especiales"],
  ["ayunos", "Ayunos"],
  ["rejuv", "ReJuv y CHECKPOINT"],
  ["confirmar", "Por confirmar"],
];
const MATCH: Record<Filter, (e: PanelEvent) => boolean> = {
  todo: () => true,
  cultos: (e) => e.type === "CULTO",
  especiales: (e) => e.featured,
  ayunos: (e) => e.type === "AYUNO",
  rejuv: (e) => e.type === "REJUV" || e.type === "CHECKPOINT",
  confirmar: (e) => e.status !== "CANCELLED" && (e.status !== "CONFIRMED" || !e.timeConfirmed),
};

function Editor({ e }: { e: PanelEvent }) {
  const [state, action] = useActionState(saveEvent, {});
  return (
    // Al guardar cambia la llave: los campos vuelven a leer lo que quedó en la base.
    <form key={e.updatedAt.getTime()} action={action} className="mt-4 grid gap-4 border-t-2 border-coal/15 pt-4 sm:grid-cols-2 lg:grid-cols-4">
      <input type="hidden" name="id" value={e.id} />
      <Labeled label="Empieza">
        <input className={control} type="datetime-local" name="startsAt" defaultValue={toLocalInput(e.startsAt)} required />
      </Labeled>
      <Labeled label="Termina">
        <input className={control} type="datetime-local" name="endsAt" defaultValue={toLocalInput(e.endsAt)} required />
      </Labeled>
      <Labeled label="Estado">
        <select className={control} name="status" defaultValue={e.status}>
          {Object.entries(STATUS_LABEL).map(([v, t]) => (
            <option key={v} value={v}>
              {t}
            </option>
          ))}
        </select>
      </Labeled>
      <Labeled label="STAMS por asistir">
        <input className={control} type="number" name="stams" min={0} max={500} defaultValue={e.stams} required />
      </Labeled>
      <Labeled label="Predica" className="lg:col-span-2">
        <input className={control} name="preacher" defaultValue={e.preacher ?? ""} />
      </Labeled>
      <Labeled label="Alabanza" className="lg:col-span-2">
        <input className={control} name="worship" defaultValue={e.worship ?? ""} />
      </Labeled>
      <Labeled label="Nota del equipo" className="sm:col-span-2 lg:col-span-4">
        <textarea className={cn(control, "min-h-20 py-2")} name="note" maxLength={500} defaultValue={e.note ?? ""} />
      </Labeled>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2 lg:col-span-4">
        <label className="flex min-h-11 items-center gap-2 font-semibold">
          <input type="checkbox" name="timeConfirmed" defaultChecked={e.timeConfirmed} className="size-5 accent-blaze" /> Hora confirmada
        </label>
        <Action>Guardar</Action>
        <Result state={state} />
      </div>
    </form>
  );
}

function Row({ e, now }: { e: PanelEvent; now: Date }) {
  const [editing, setEditing] = useState(false);
  const past = e.endsAt < now;
  const details = [e.preacher && `Predica: ${e.preacher}`, e.worship && `Alabanza: ${e.worship}`].filter(Boolean).join(" · ");
  return (
    <li className={cn("px-4 py-4", e.featured && "bg-[#fbdccb]", e.status === "CANCELLED" && "opacity-55")}>
      <div className="grid gap-x-5 gap-y-1 sm:grid-cols-[6.5rem_minmax(0,1fr)_auto]">
        <div>
          <b className="first-letter:uppercase">{formatDay(e.startsAt)}</b>
          <span className="block text-sm text-ash">
            {formatTime(e.startsAt)}
            {!e.timeConfirmed && <span className="block font-semibold text-rust">hora sin confirmar</span>}
          </span>
        </div>
        <div>
          <h4 className="text-lg font-bold leading-snug">{e.title}</h4>
          <p className="text-ash">
            {e.type === "CULTO" ? (e.format ?? "Culto") : TYPE_LABEL[e.type]}
            {e.theme && ` · ${e.theme}`}
            {e.verse && e.verseUrl && (
              <>
                {" · "}
                <a href={e.verseUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-rust underline underline-offset-2">
                  {e.verse}
                </a>
              </>
            )}
          </p>
          {details && <p className="mt-1 font-semibold">{details}</p>}
          {e.note && <p className="mt-1 max-w-[70ch] text-sm text-ash">{e.note}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 sm:flex-col sm:items-end">
          <span className={cn("text-sm font-semibold", e.status === "CONFIRMED" ? "text-coal" : "text-rust")}>{STATUS_LABEL[e.status]}</span>
          <span className="st-title flex items-center gap-1.5 text-lg">
            <Coin /> {e.stams}
          </span>
          {(past || e._count.checkIns > 0) && <span className="text-sm font-semibold">{e._count.checkIns} {e._count.checkIns === 1 ? "asistió" : "asistieron"}</span>}
          <button type="button" aria-expanded={editing} onClick={() => setEditing(!editing)} className="min-h-11 cursor-pointer font-semibold text-rust underline underline-offset-4">
            {editing ? "Cerrar" : "Editar"}
          </button>
        </div>
      </div>
      {editing && <Editor e={e} />}
    </li>
  );
}

export function Schedule({ events, now }: { events: PanelEvent[]; now: Date }) {
  const [filter, setFilter] = useState<Filter>("todo");
  const [showPast, setShowPast] = useState(false);
  const pastCount = events.filter((e) => e.endsAt < now).length;
  const months = useMemo(() => {
    const shown = events.filter((e) => MATCH[filter](e) && (showPast || e.endsAt >= now));
    return [...Map.groupBy(shown, (e) => formatMonth(e.startsAt))];
  }, [events, filter, showPast, now]);

  return (
    <>
      <ol className="mb-8 grid grid-cols-2 gap-2 border-4 border-coal p-2 lg:grid-cols-4">
        {SERIES.map((s, i) => {
          const list = events.filter((e) => e.series === s.id && e.type === "CULTO" && e.status !== "CANCELLED");
          const done = list.filter((e) => e.endsAt < now).length;
          return (
            <li key={s.id} className={cn("p-3 text-coal sm:p-4", i === 3 ? "bg-coin" : "bg-blaze")}>
              <h3 className="st-title text-lg sm:text-2xl">{s.name}</h3>
              <p>{s.months}</p>
              <p className="mt-2 font-bold">
                {done} de {list.length} cultos
              </p>
            </li>
          );
        })}
      </ol>
      <Chips options={FILTERS} value={filter} onChange={setFilter} />
      {pastCount > 0 && (
        <label className="mt-3 flex min-h-11 items-center gap-2 font-semibold">
          <input type="checkbox" checked={showPast} onChange={(e) => setShowPast(e.target.checked)} className="size-5 accent-blaze" />
          Mostrar los {pastCount} que ya pasaron
        </label>
      )}
      {months.length === 0 && <p className="py-8 text-ash">No hay eventos con ese filtro.</p>}
      {months.map(([month, list]) => (
        <section key={month} className="mt-8">
          <h3 className="st-title border-b-4 border-coal pb-1 text-2xl">{month}</h3>
          <ul className="divide-y divide-coal/15">
            {list.map((e) => (
              <Row key={e.id} e={e} now={now} />
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
