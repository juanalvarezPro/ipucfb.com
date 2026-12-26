"use client";

import { useEffect, useState } from "react";
import { FIRST_CULTO, TERM_START } from "@/config/youth";

/** Al llegar a cero pasa sola a la siguiente fecha. */
const TARGETS = [
  { at: new Date(TERM_START).getTime(), label: "Inscríbete antes del 1 de enero. Arranca la nueva directiva en:" },
  { at: new Date(FIRST_CULTO).getTime(), label: "Primer culto del año, viernes 15 de enero a las 7:00 p. m. Faltan:" },
];

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [
    ["días", Math.floor(s / 86400)],
    ["horas", Math.floor((s % 86400) / 3600)],
    ["min", Math.floor((s % 3600) / 60)],
    ["seg", s % 60],
  ] as const;
}

export function Countdown() {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0); // tras hidratar: evita desajuste servidor/cliente
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);

  const target = now == null ? TARGETS[0] : TARGETS.find((t) => t.at > now);
  if (!target) return <p className="st-title text-2xl text-coin">El año ya arrancó. Te esperamos el viernes.</p>;

  return (
    <div>
      {/* Antes de hidratar no se sabe qué fecha toca: el texto espera sin mover la página */}
      <p className={now == null ? "invisible" : "text-smoke"}>{target.label}</p>
      <div role="timer" className="mt-3 grid max-w-md grid-cols-4 gap-2">
        {parts(now == null ? 0 : target.at - now).map(([label, value]) => (
          <div key={label} className="bg-coal-soft px-2 py-3 text-center">
            <span className="st-title block text-3xl tabular-nums text-coin sm:text-4xl">
              {now == null ? "--" : String(value).padStart(2, "0")}
            </span>
            <span className="text-sm text-smoke">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
