import { cn } from "@/lib/cn";

/* SVG propios y livianos: next/image no aporta nada aquí. */
/* eslint-disable @next/next/no-img-element */

export function StaminaLogo({ className }: { className?: string }) {
  return <img src="/brand/stamina/logo.svg" alt="STAMINA" width={994} height={240} className={cn("h-auto", className)} />;
}

export function Coin({ className }: { className?: string }) {
  return <img src="/brand/stamina/coin.svg" alt="" width={16} height={16} className={cn("inline-block shrink-0", className ?? "size-[1em]")} />;
}

export function Loading({ label }: { label: string }) {
  return <p className="px-5 py-24 text-center text-smoke">{label}</p>;
}
