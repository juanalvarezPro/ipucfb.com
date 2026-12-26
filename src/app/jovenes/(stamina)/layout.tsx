import type { Metadata } from "next";
import { archivo } from "@/components/stamina/font";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function StaminaLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${archivo.variable} min-h-svh bg-coal text-bone`}>{children}</div>;
}
