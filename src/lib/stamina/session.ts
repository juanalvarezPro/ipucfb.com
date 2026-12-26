import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getPrisma } from "@/lib/prisma";
import { newToken, sha256 } from "./crypto";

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
