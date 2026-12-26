import { getPrisma } from "@/lib/prisma";
import { openEventAt } from "@/lib/stamina/checkin";
import { qrToken } from "@/lib/stamina/crypto";
import { currentTeam } from "@/lib/stamina/session";
import { formatLong, formatTime } from "@/lib/stamina/time";
import { opensAt } from "@/lib/stamina/rules";

export type QrState =
  | { open: true; token: string; title: string; count: number; latest: { id: string; name: string }[] }
  | { open: false; next: string | null };

/** Lo consulta la pantalla del QR cada pocos segundos. Solo con sesión del equipo. */
export async function GET() {
  if (!(await currentTeam())) return Response.json({ error: "Sin sesión" }, { status: 401 });
  const now = new Date();
  const db = getPrisma();
  const event = await openEventAt(now);
  const headers = { "Cache-Control": "no-store" };

  if (!event) {
    const next = await db.youthEvent.findFirst({
      where: { status: { not: "CANCELLED" }, startsAt: { gt: now } },
      orderBy: { startsAt: "asc" },
    });
    const state: QrState = { open: false, next: next && `${formatLong(next.startsAt)}, ${formatTime(opensAt(next))}` };
    return Response.json(state, { headers });
  }

  const [count, latest] = await Promise.all([
    db.youthCheckIn.count({ where: { eventId: event.id } }),
    db.youthCheckIn.findMany({
      where: { eventId: event.id },
      orderBy: { arrivedAt: "desc" },
      take: 6,
      select: { id: true, account: { select: { name: true } } },
    }),
  ]);
  const state: QrState = {
    open: true,
    token: qrToken(now),
    title: event.title,
    count,
    latest: latest.map((c) => ({ id: c.id, name: c.account.name.split(" ")[0] })),
  };
  return Response.json(state, { headers });
}
