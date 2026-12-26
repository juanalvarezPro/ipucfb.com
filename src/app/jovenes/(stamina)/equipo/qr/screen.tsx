"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Coin, StaminaLogo } from "@/components/stamina/brand";
import type { QrState } from "./estado/route";

const POLL_MS = 5_000;
/** Sin noticias del servidor por más de esto, el código en pantalla ya no sirve. */
const STALE_MS = 45_000;

export function QrScreen() {
  const router = useRouter();
  const [state, setState] = useState<QrState | null>(null);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let last = Date.now();
    let stop = false;
    const load = async () => {
      try {
        const res = await fetch("/jovenes/equipo/qr/estado", { cache: "no-store" });
        if (res.status === 401) return router.push("/jovenes/equipo/entrar");
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as QrState;
        if (stop) return;
        last = Date.now();
        setState(data);
        setOffline(false);
      } catch {
        if (!stop && Date.now() - last > STALE_MS) setOffline(true);
      }
    };
    void load();
    const id = window.setInterval(load, POLL_MS);
    // Que la tablet o el televisor no se apague durante el evento.
    let lock: WakeLockSentinel | undefined;
    const keepAwake = () => {
      if (document.visibilityState === "visible") navigator.wakeLock?.request("screen").then((l) => (lock = l), () => {});
    };
    keepAwake();
    document.addEventListener("visibilitychange", keepAwake);
    return () => {
      stop = true;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", keepAwake);
      void lock?.release();
    };
  }, [router]);

  return (
    <main className="mx-auto grid min-h-svh max-w-6xl content-center items-center gap-10 px-5 py-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="order-2 md:order-1">
        <Link href="/jovenes/equipo" aria-label="Volver al panel">
          <StaminaLogo className="w-full max-w-md" />
        </Link>
        {!state && <p className="mt-8 text-xl text-smoke">Cargando…</p>}
        {state?.open && (
          <>
            <h1 className="st-title mt-8 text-4xl lg:text-6xl">{state.title}</h1>
            <p className="mt-4 text-xl text-smoke">Abre la cámara, apunta al código y recibe tus STAMS.</p>
            <p className="st-title mt-8 flex items-center gap-3 text-5xl text-coin">
              <Coin /> {state.count} <span className="text-2xl text-bone">{state.count === 1 ? "llegó" : "llegaron"}</span>
            </p>
            <ul className="mt-4 flex flex-wrap gap-2" aria-live="polite">
              {state.latest.map((p) => (
                <li key={p.id} className="st-coin-pop bg-blaze px-3 py-1 text-lg font-bold text-coal">
                  {p.name}
                </li>
              ))}
            </ul>
          </>
        )}
        {state && !state.open && (
          <>
            <h1 className="st-title mt-8 text-4xl lg:text-5xl">El QR está dormido</h1>
            <p className="mt-4 text-xl text-smoke">
              {state.next ? `Se enciende solo: ${state.next}.` : "No hay más eventos programados."}
            </p>
          </>
        )}
      </div>
      <div className="order-1 md:order-2">
        {offline ? (
          <p role="alert" className="grid aspect-square place-items-center bg-blaze p-8 text-center text-2xl font-bold text-coal">
            Sin conexión. El código vuelve cuando regrese el internet.
          </p>
        ) : state?.open ? (
          <div className="st-pixel bg-bone p-6 sm:p-10">
            <QRCodeSVG
              value={`${window.location.origin}/jovenes/qr?t=${state.token}`}
              title="Código QR de entrada"
              className="h-auto w-full"
              bgColor="#f5efe6"
              fgColor="#141210"
              level="M"
            />
          </div>
        ) : (
          <div className="st-pixel grid aspect-square place-items-center bg-coal-soft">
            <Coin className="size-40 opacity-30" />
          </div>
        )}
      </div>
    </main>
  );
}
