import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { SCAN_COOKIE, scanFor } from "@/lib/stamina/checkin";
import { SCAN_TTL_S, isFreshQr, scanToken } from "@/lib/stamina/crypto";
import { cookieOptions, currentAccount } from "@/lib/stamina/session";

/** Destino del QR único. El evento no viaja en el código: lo decide la hora. */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("t") ?? "";
  const now = new Date();
  const go = (path: string) => NextResponse.redirect(new URL(path, request.url), 303);

  const account = await currentAccount();
  if (!isFreshQr(token, now)) return go(account ? "/jovenes/cuenta?qr=vencido" : "/jovenes/entrar?qr=vencido");
  if (account) return go(`/jovenes/cuenta?qr=${await scanFor(account, now)}`);

  // Aún no entra: guardamos su hora de llegada mientras crea la cuenta.
  (await cookies()).set(SCAN_COOKIE, scanToken(now), cookieOptions(SCAN_TTL_S));
  return go("/jovenes/entrar?qr=listo");
}
