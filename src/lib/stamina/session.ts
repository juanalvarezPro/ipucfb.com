import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { PASS_TTL_S, calendarPass, newToken, readCalendarPass, sha256 } from "./crypto";

const COOKIE = { account: "stamina_joven", team: "stamina_equipo" } as const;
const DAYS = { account: 180, team: 30 } as const;
type Kind = keyof typeof COOKIE;

export const cookieOptions = (maxAge: number) =>
  ({ httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge }) as const;

export async function openSession(kind: Kind, id: string) {
  const token = newToken();
  const maxAge = DAYS[kind] * 86_400;
  await getPrisma().youthSession.create({
    data: {
      tokenHash: sha256(token),
      expiresAt: new Date(Date.now() + maxAge * 1000),
      ...(kind === "account" ? { accountId: id } : { teamId: id }),
    },
  });
  (await cookies()).set(COOKIE[kind], token, cookieOptions(maxAge));
}

export async function closeSession(kind: Kind) {
  const jar = await cookies();
  const token = jar.get(COOKIE[kind])?.value;
  if (token) await getPrisma().youthSession.deleteMany({ where: { tokenHash: sha256(token) } });
  jar.delete(COOKIE[kind]);
}

async function readSession(kind: Kind) {
  const token = (await cookies()).get(COOKIE[kind])?.value;
  if (!token) return null;
  const session = await getPrisma().youthSession.findUnique({
    where: { tokenHash: sha256(token) },
    select: {
      expiresAt: true,
      account: { select: { id: true, name: true, whatsapp: true } },
      team: { select: { id: true, name: true, role: true } },
    },
  });
  return session && session.expiresAt > new Date() ? session : null;
}

export const currentAccount = cache(async () => (await readSession("account"))?.account ?? null);
export const currentTeam = cache(async () => (await readSession("team"))?.team ?? null);

export async function requireAccount() {
  return (await currentAccount()) ?? redirect("/jovenes/entrar");
}
export async function requireTeam() {
  return (await currentTeam()) ?? redirect("/jovenes/equipo/entrar");
}

/* ── Calendario del equipo ─────────────────────────────────────
 * Basta el correo, así que este pase NO abre el panel: allí hay datos de
 * menores y peticiones de oración, y eso sigue pidiendo contraseña.
 */
const PASS_COOKIE = "stamina_calendario";

export async function openCalendar(teamId: string) {
  (await cookies()).set(PASS_COOKIE, calendarPass(teamId, new Date()), cookieOptions(PASS_TTL_S));
}
export async function closeCalendar() {
  (await cookies()).delete(PASS_COOKIE);
}
export const currentReviewer = cache(async () => {
  const team = await currentTeam();
  if (team) return { id: team.id, name: team.name };
  const pass = (await cookies()).get(PASS_COOKIE)?.value;
  await connection(); // la fecha solo se puede leer al atender la visita
  const id = readCalendarPass(pass, new Date());
  return id ? getPrisma().youthTeamMember.findUnique({ where: { id }, select: { id: true, name: true } }) : null;
});
export async function requireReviewer() {
  return (await currentReviewer()) ?? redirect("/jovenes/equipo/calendario");
}
