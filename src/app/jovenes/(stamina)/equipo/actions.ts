"use server";

import { randomInt } from "node:crypto";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/components/stamina/form";
import { MANUAL_BONUS } from "@/config/stamina";
import { getPrisma } from "@/lib/prisma";
import { recordCheckIn } from "@/lib/stamina/checkin";
import { hashSecret, sha256 } from "@/lib/stamina/crypto";
import { LOCKED_MESSAGE, checkLogin } from "@/lib/stamina/login";
import { isOpen, opensAt } from "@/lib/stamina/rules";
import { closeSession, openSession, requireTeam } from "@/lib/stamina/session";
import { fromLocalInput } from "@/lib/stamina/time";

/* ── Acceso ────────────────────────────────────────────────── */

export async function loginTeam(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z.object({ email: z.email(), password: z.string().min(1) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Escribe tu correo y tu contraseña" };
  const member = await getPrisma().youthTeamMember.findUnique({ where: { email: parsed.data.email.trim().toLowerCase() } });
  const result = await checkLogin("team", member && { ...member, hash: member.passwordHash }, parsed.data.password);
  if (result === "locked") return { error: LOCKED_MESSAGE };
  if (result === "bad" || !member) return { error: "Correo o contraseña incorrectos" };
  await openSession("team", member.id);
  redirect("/jovenes/equipo");
}

export async function activateTeam(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z
    .object({ token: z.string().min(20), password: z.string().min(4, "Usa al menos 4 letras o números").max(200) })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const inviteHash = sha256(parsed.data.token);
  const passwordHash = await hashSecret(parsed.data.password);
  const db = getPrisma();
  const member = await db.youthTeamMember.findUnique({ where: { inviteHash }, select: { id: true } });
  // El enlace se gasta en la misma operación: sirve una sola vez.
  const used = await db.youthTeamMember.updateMany({
    where: { inviteHash, inviteExpiresAt: { gt: new Date() } },
    data: { passwordHash, inviteHash: null, inviteExpiresAt: null, failedLogins: 0, lockedUntil: null },
  });
  if (!member || used.count === 0) return { error: "Este enlace ya se usó o venció. Pide uno nuevo." };
  await db.youthSession.deleteMany({ where: { teamId: member.id } });
  await openSession("team", member.id);
  redirect("/jovenes/equipo/calendario");
}

export async function logoutTeam() {
  await closeSession("team");
  redirect("/jovenes/equipo/entrar");
}

/* ── Eventos ───────────────────────────────────────────────── */

const optional = z.string().trim().max(500).transform((v) => v || null);
const localDate = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Revisa la fecha y la hora");
const eventSchema = z.object({
  id: z.string(),
  startsAt: localDate,
  endsAt: localDate,
  timeConfirmed: z.literal("on").optional(),
  status: z.enum(["CONFIRMED", "PROPOSED", "PENDING", "CANCELLED"]),
  stams: z.coerce.number().int().min(0).max(500),
  preacher: optional,
  worship: optional,
  note: optional,
});

export async function saveEvent(_: FormState, form: FormData): Promise<FormState> {
  const team = await requireTeam();
  const parsed = eventSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, timeConfirmed, ...d } = parsed.data;
  const startsAt = fromLocalInput(d.startsAt);
  const endsAt = fromLocalInput(d.endsAt);
  if (endsAt <= startsAt) return { error: "El evento debe terminar después de empezar" };
  await getPrisma().youthEvent.update({ where: { id }, data: { ...d, startsAt, endsAt, timeConfirmed: Boolean(timeConfirmed), editedAt: new Date(), editedById: team.id } });
  refresh();
  return { ok: "Guardado" };
}

/* ── Jóvenes ───────────────────────────────────────────────── */

export async function giveBonus(_: FormState, form: FormData): Promise<FormState> {
  const team = await requireTeam();
  const parsed = z
    .object({
      accountId: z.string(),
      reason: z.enum(["SERVE", "FRIEND", "TALENT", "WEEK", "ADJUST"]),
      amount: z.coerce.number().int().min(-1000).max(1000),
      note: optional,
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Revisa los datos del bono" };
  const { accountId, reason, note } = parsed.data;
  const amount = reason === "ADJUST" ? parsed.data.amount : MANUAL_BONUS[reason];
  if (amount === 0) return { error: "Escribe cuántos STAMS" };
  if (reason === "ADJUST" && !note) return { error: "Escribe el motivo del ajuste" };
  await getPrisma().youthStamEntry.create({ data: { accountId, reason, amount, note, teamId: team.id } });
  refresh();
  return { ok: `${amount > 0 ? "+" : ""}${amount} STAMS` };
}

export async function redeemReward(_: FormState, form: FormData): Promise<FormState> {
  const team = await requireTeam();
  const accountId = String(form.get("accountId"));
  const reward = await getPrisma().youthReward.findFirst({ where: { id: String(form.get("rewardId")), active: true } });
  if (!reward) return { error: "Elige un premio" };

  const done = await getPrisma().$transaction(async (tx) => {
    // Bloquea la cuenta: dos canjes a la vez no pueden gastar el mismo saldo.
    await tx.$queryRaw`SELECT id FROM "YouthAccount" WHERE id = ${accountId} FOR UPDATE`;
    const { _sum } = await tx.youthStamEntry.aggregate({ where: { accountId }, _sum: { amount: true } });
    if ((_sum.amount ?? 0) < reward.cost) return false;
    await tx.youthStamEntry.create({
      data: { accountId, reason: "REDEEM", amount: -reward.cost, rewardId: reward.id, teamId: team.id },
    });
    return true;
  });
  if (!done) return { error: "No le alcanzan los STAMS" };
  refresh();
  return { ok: `Canjeado: ${reward.title}` };
}

export async function manualCheckIn(_: FormState, form: FormData): Promise<FormState> {
  const team = await requireTeam();
  const event = await getPrisma().youthEvent.findUnique({ where: { id: String(form.get("eventId")) } });
  const now = new Date();
  if (!event || opensAt(event) > now) return { error: "Elige un evento que ya haya empezado" };
  // Durante el evento cuenta la hora real; si ya pasó, queda como puntual.
  const at = isOpen(event, now) ? now : event.startsAt;
  const isNew = await recordCheckIn(String(form.get("accountId")), event, at, "TEAM", team.id);
  if (!isNew) return { error: "Ya tenía registrada esa asistencia" };
  refresh();
  return { ok: "Asistencia registrada" };
}

/** Quita una asistencia mal registrada, junto con los STAMS que dio. */
export async function removeCheckIn(form: FormData) {
  await requireTeam();
  await getPrisma().youthCheckIn.deleteMany({ where: { id: String(form.get("checkInId")) } });
  refresh();
}

/** PIN temporal: se muestra una vez al equipo y cierra las sesiones abiertas. */
export async function resetPin(_: FormState, form: FormData): Promise<FormState> {
  await requireTeam();
  const id = String(form.get("accountId"));
  const pin = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const db = getPrisma();
  const pinHash = await hashSecret(pin);
  await db.$transaction([
    db.youthAccount.update({ where: { id }, data: { pinHash, failedLogins: 0, lockedUntil: null } }),
    db.youthSession.deleteMany({ where: { accountId: id } }),
  ]);
  return { ok: `PIN nuevo: ${pin}` };
}
