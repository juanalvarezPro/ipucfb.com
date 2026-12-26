"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Refresca el panel mientras hay un evento abierto, para ver las llegadas en vivo. */
export function LiveRefresh() {
  const router = useRouter();
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 15_000);
    return () => window.clearInterval(id);
  }, [router]);
  return null;
}
