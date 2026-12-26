"use client";

import { useActionState, useMemo, useState } from "react";
import type { YouthReward } from "@prisma/client";
import { Coin } from "@/components/stamina/brand";
import { MANUAL_BONUS, REASON_LABEL } from "@/config/stamina";
import { cn } from "@/lib/cn";
import type { PanelEvent, Person } from "@/lib/stamina/panel";
import { opensAt } from "@/lib/stamina/rules";
import { formatDay, formatTime } from "@/lib/stamina/time";
import { giveBonus, manualCheckIn, redeemReward, removeCheckIn, resetPin } from "./actions";
import { Action, Chips, Labeled, Result, control } from "./ui";

const ARRIVAL = { EARLY: "a orar", ON_TIME: "puntual", LATE: "tarde" } as const;
type Shared = { events: PanelEvent[]; rewards: YouthReward[]; now: Date };

function Manage({ p, accountId, events, rewards, now }: { p: Person; accountId: string } & Shared) {
  const [reason, setReason] = useState<keyof typeof MANUAL_BONUS | "ADJUST">("SERVE");
  const [bonus, bonusAction] = useActionState(giveBonus, {});
  const [redeem, redeemAction] = useActionState(redeemReward, {});
  const [checkIn, checkInAction] = useActionState(manualCheckIn, {});
  const [pin, pinAction] = useActionState(resetPin, {});
  const title = new Map(events.map((e) => [e.id, e.title]));
  const done = new Set(p.checkIns.map((c) => c.eventId));
  // Solo eventos que ya abrieron, del más reciente al más antiguo.
  const missing = events.filter((e) => e.status !== "CANCELLED" && !done.has(e.id) && opensAt(e) <= now).reverse();
  const affordable = rewards.filter((r) => r.cost <= p.balance);
  const account = <input type="hidden" name="accountId" value={accountId} />;

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <form action={bonusAction} className="space-y-3">
        {account}
        <Labeled label="Dar un bono">
          <select className={control} name="reason" value={reason} onChange={(e) => setReason(e.target.value as typeof reason)}>
            {Object.entries(MANUAL_BONUS).map(([r, n]) => (
              <option key={r} value={r}>
                {REASON_LABEL[r as keyof typeof MANUAL_BONUS]} (+{n})
              </option>
            ))}
            <option value="ADJUST">Otro ajuste…</option>
          </select>
        </Labeled>
        {reason === "ADJUST" ? (
          <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3">
            <Labeled label="STAMS">
              <input className={control} type="number" name="amount" min={-1000} max={1000} required />
            </Labeled>
            <Labeled label="Motivo">
              <input className={control} name="note" required />
            </Labeled>
          </div>
        ) : (
          <>
            <input type="hidden" name="amount" value={MANUAL_BONUS[reason]} />
            <input type="hidden" name="note" value="" />
          </>
        )}
        <Action>Dar STAMS</Action> <Result state={bonus} />
      </form>
      <form action={redeemAction} className="space-y-3">
        {account}
        <Labeled label="Canjear en la tienda">
          <select className={control} name="rewardId" disabled={affordable.length === 0}>
            {affordable.length === 0 && <option>Todavía no le alcanza para nada</option>}
            {affordable.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title} ({r.cost})
              </option>
            ))}
          </select>
        </Labeled>
        <Action disabled={affordable.length === 0}>Canjear</Action> <Result state={redeem} />
      </form>
      <form action={checkInAction} className="space-y-3">
        {account}
        <Labeled label="Registrar asistencia a mano">
          <select className={control} name="eventId" disabled={missing.length === 0}>
            {missing.length === 0 && <option>No le falta ninguno</option>}
            {missing.map((e) => (
              <option key={e.id} value={e.id}>
                {formatDay(e.startsAt)} · {e.title}
              </option>
            ))}
          </select>
        </Labeled>
        <Action disabled={missing.length === 0}>Registrar</Action> <Result state={checkIn} />
      </form>
      <form action={pinAction} className="space-y-3">
        {account}
        <p className="text-sm font-semibold">¿Olvidó su PIN?</p>
        <p className="text-sm text-ash">Crea uno nuevo, díselo en persona y su sesión anterior se cierra.</p>
        <Action>Crear PIN nuevo</Action> <Result state={pin} />
      </form>
      {p.checkIns.length > 0 && (
        <div className="md:col-span-2">
          <p className="mb-2 text-sm font-semibold">Asistencias</p>
          <ul className="divide-y divide-coal/15">
            {p.checkIns.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-4">
                <span>
                  {formatDay(c.arrivedAt)}, {formatTime(c.arrivedAt)} ({ARRIVAL[c.arrival]}
                  {c.source === "TEAM" && ", a mano"}) · {title.get(c.eventId)}
                </span>
                <form action={removeCheckIn}>
                  <input type="hidden" name="checkInId" value={c.id} />
                  <button
                    onClick={(e) => {
                      if (!window.confirm(`¿Quitar esta asistencia de ${p.name}? También se descuentan los STAMS que dio.`)) e.preventDefault();
                    }}
                    className="min-h-11 cursor-pointer text-sm font-semibold text-rust underline underline-offset-4">Quitar y descontar STAMS</button>
                </form>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function PersonRow({ p, ...shared }: { p: Person } & Shared) {
  const [open, setOpen] = useState(false);
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 px-4 py-3 text-left hover:bg-bone-deep sm:grid-cols-[minmax(0,1fr)_9rem_8rem_5rem]"
      >
        <span className="text-lg font-bold">{p.name}</span>
        <span className="hidden sm:block">{p.checkIns.length} {p.checkIns.length === 1 ? "asistencia" : "asistencias"}</span>
        <span className={cn("hidden text-sm sm:block", !(p.accountId && p.survey) && "font-semibold text-rust")}>
          {!p.accountId ? "Sin cuenta" : p.survey ? "Encuesta lista" : "Falta encuesta"}
        </span>
        <span className="st-title flex items-center justify-end gap-1.5 text-xl">
          <Coin /> {p.balance}
        </span>
      </button>
      {open && (
        <div className="space-y-6 border-l-8 border-blaze bg-white px-4 py-5">
          <a href={`https://wa.me/${p.whatsapp}`} target="_blank" rel="noopener noreferrer" className="inline-block font-semibold text-rust underline underline-offset-4">
            Escribirle por WhatsApp: +{p.whatsapp}
          </a>
          {p.accountId && <Manage p={p} accountId={p.accountId} {...shared} />}
          {p.survey ? (
            <dl className="grid gap-x-8 gap-y-3 md:grid-cols-2">
              {p.survey.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-sm font-semibold text-ash">{k}</dt>
                  <dd className="whitespace-pre-line">{v}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-ash">Aún no llena la encuesta de /jovenes con este WhatsApp.</p>
          )}
        </div>
      )}
    </li>
  );
}

type Sort = "nombre" | "stams" | "asistencias";
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function People({ people, ...shared }: { people: Person[] } & Shared) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("nombre");
  const shown = useMemo(() => {
    const list = people.filter((p) => plain(p.name).includes(plain(q)) || p.whatsapp.includes(q.replace(/\s/g, "") || " "));
    return list.sort((a, b) =>
      sort === "stams" ? b.balance - a.balance : sort === "asistencias" ? b.checkIns.length - a.checkIns.length : a.name.localeCompare(b.name, "es"),
    );
  }, [people, q, sort]);

  if (people.length === 0) {
    return <p className="border-2 border-dashed border-ash/50 px-5 py-10 text-center text-ash">Aquí aparecen los jóvenes cuando creen su cuenta o llenen la encuesta.</p>;
  }
  return (
    <>
      <div className="mb-4 flex flex-wrap items-end gap-4">
        <Labeled label="Buscar por nombre o WhatsApp" className="w-full sm:w-80">
          <input className={control} type="search" value={q} onChange={(e) => setQ(e.target.value)} />
        </Labeled>
        <Chips
          options={[
            ["nombre", "Nombre"],
            ["stams", "Más STAMS"],
            ["asistencias", "Más asistencias"],
          ]}
          value={sort}
          onChange={setSort}
        />
      </div>
      {shown.length === 0 && <p className="py-6 text-ash">Nadie coincide con «{q}».</p>}
      <ul className="divide-y divide-coal/15 border-y-4 border-coal">
        {shown.map((p) => (
          <PersonRow key={p.key} p={p} {...shared} />
        ))}
      </ul>
    </>
  );
}
