import "server-only";
import { Prisma, type YouthCheckInSource, type YouthEvent } from "@prisma/client";
import { cookies } from "next/headers";
import { after } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { notifyCheckIn } from "@/lib/wasapi";
import { readScan } from "./crypto";
import { OPENS_BEFORE_MIN, STREAK_LENGTH, STREAK_STAMS, arrivalFor, completesStreak, findOpenEvent } from "./rules";

export const SCAN_COOKIE = "stamina_scan";

export type ScanResult = "ok" | "repetido" | "cerrado" | "vencido";

export async function openEventAt(at: Date) {
  const events = await getPrisma().youthEvent.findMany({
    where: {
      status: { not: "CANCELLED" },
      startsAt: { lte: new Date(at.getTime() + OPENS_BEFORE_MIN * 60_000) },
      endsAt: { gte: at },
    },
  });
  return findOpenEvent(events, at);
}

/** Registra la asistencia y sus STAMS en una sola transacción. false = ya estaba. */
export async function recordCheckIn(
  accountId: string,
  event: YouthEvent,
  arrivedAt: Date,
  source: YouthCheckInSource,
  teamId?: string,
): Promise<boolean> {
  const arrival = arrivalFor(event.startsAt, arrivedAt);
  try {
    await getPrisma().$transaction(async (tx) => {
      // La llave única (joven, evento) impide cobrar dos veces el mismo evento.
      const checkIn = await tx.youthCheckIn.create({ data: { accountId, eventId: event.id, arrivedAt, arrival, source } });
      const base = { accountId, eventId: event.id, checkInId: checkIn.id, teamId };
      const entries: Prisma.YouthStamEntryCreateManyInput[] = [{ ...base, amount: event.stams, reason: "ATTENDANCE" }];
      if (arrival === "EARLY" && event.earlyBonus > 0) {
        entries.push({ ...base, amount: event.earlyBonus, reason: "EARLY" });
      }
      if (event.type === "CULTO") {
        const cultos = await tx.youthEvent.findMany({
          where: { type: "CULTO", status: { not: "CANCELLED" }, startsAt: { lte: event.startsAt } },
          orderBy: { startsAt: "desc" },
          take: STREAK_LENGTH,
          select: {
            checkIns: { where: { accountId }, select: { id: true } },
            entries: { where: { accountId, reason: "STREAK" }, select: { id: true } },
          },
        });
        const history = cultos.map((c) => ({ attended: c.checkIns.length > 0, streakPaid: c.entries.length > 0 }));
        if (completesStreak(history)) entries.push({ ...base, amount: STREAK_STAMS, reason: "STREAK" });
      }
      await tx.youthStamEntry.createMany({ data: entries });
    });
    return true;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return false;
    throw error;
  }
}

/** Escaneo del QR: el servidor decide qué evento es según la hora. */
export async function scanFor(account: { id: string; name: string; whatsapp: string }, at: Date): Promise<ScanResult> {
  const event = await openEventAt(at);
  if (!event) return "cerrado";
  if (!(await recordCheckIn(account.id, event, at, "QR"))) return "repetido";

  after(async () => {
    const [earned, total] = await Promise.all([
      getPrisma().youthStamEntry.aggregate({ where: { accountId: account.id, eventId: event.id }, _sum: { amount: true } }),
      getPrisma().youthStamEntry.aggregate({ where: { accountId: account.id }, _sum: { amount: true } }),
    ]);
    await notifyCheckIn({
      phone: account.whatsapp,
      name: account.name,
      event: event.title,
      earned: earned._sum.amount ?? 0,
      total: total._sum.amount ?? 0,
    });
  });
  return "ok";
}

/** Tras entrar o crear la cuenta: usa el escaneo guardado, con su hora original. */
export async function consumePendingScan(account: { id: string; name: string; whatsapp: string }): Promise<ScanResult | null> {
  const jar = await cookies();
  const raw = jar.get(SCAN_COOKIE)?.value;
  if (!raw) return null;
  jar.delete(SCAN_COOKIE);
  const at = readScan(raw, new Date());
  return at ? scanFor(account, at) : "vencido";
}
