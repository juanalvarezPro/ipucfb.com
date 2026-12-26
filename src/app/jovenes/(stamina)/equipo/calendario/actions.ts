"use server";

import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/components/stamina/form";
import { TYPE_LABEL } from "@/config/stamina";
import { getPrisma } from "@/lib/prisma";
import { closeCalendar, closeSession, openCalendar, requireReviewer } from "@/lib/stamina/session";
import { fromLocalInput } from "@/lib/stamina/time";

const id = z.string().min(1).max(60);
const text = (max: number) => z.string().trim().max(max, `Máximo ${max} letras`).transform((v) => v || null);

export async function enterCalendar(_: FormState, form: FormData): Promise<FormState> {
  const email = z.email().safeParse(String(form.get("email")).trim().toLowerCase());
  if (!email.success) return { error: "Escribe tu correo completo" };
  const member = await getPrisma().youthTeamMember.findUnique({ where: { email: email.data }, select: { id: true } });
  if (!member) return { error: "Ese correo no está en el equipo. Revisa que sea el mismo que le diste a Juan." };
  await openCalendar(member.id);
  redirect("/jovenes/equipo/calendario");
}

export async function leaveCalendar() {
  await closeCalendar();
  await closeSession("team");
  redirect("/jovenes/equipo/calendario");
}

/** Mi check sobre un evento. `vote: null` lo quita. */
export async function reviewEvent(eventId: string, vote: "OK" | "CHANGE" | null, note = ""): Promise<FormState> {
  const { id: teamId } = await requireReviewer();
  const parsed = z.object({ eventId: id, vote: z.enum(["OK", "CHANGE"]).nullable(), note: text(600) }).safeParse({ eventId, vote, note });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const db = getPrisma();
  if (d.vote) {
    const data = { vote: d.vote, note: d.vote === "CHANGE" ? d.note : null };
    await db.youthEventReview.upsert({
      where: { teamId_eventId: { teamId, eventId: d.eventId } },
      create: { teamId, eventId: d.eventId, ...data },
      update: data,
    });
  } else {
    await db.youthEventReview.deleteMany({ where: { teamId, eventId: d.eventId } });
  }
  refresh();
  return { ok: "Guardado" };
}

/** «Todo el mes me sirve»: solo marca lo que no he revisado, sin pisar mis comentarios. */
export async function approveAll(eventIds: string[]): Promise<FormState> {
  const { id: teamId } = await requireReviewer();
  const ids = z.array(id).max(60).parse(eventIds);
  await getPrisma().youthEventReview.createMany({
    data: ids.map((eventId) => ({ teamId, eventId, vote: "OK" as const })),
    skipDuplicates: true,
  });
  refresh();
  return { ok: "Guardado" };
}

/** Un voto por persona: elegir otra frase mueve el voto. */
export async function voteMotto(mottoId: string | null): Promise<FormState> {
  const team = await requireReviewer();
  await getPrisma().youthTeamMember.update({ where: { id: team.id }, data: { mottoId: id.nullable().parse(mottoId) } });
  refresh();
  return { ok: "Voto guardado" };
}

export async function addMotto(form: FormData): Promise<FormState> {
  const team = await requireReviewer();
  const parsed = z
    .object({ phrase: z.string().trim().min(3, "Escribe la frase").max(80, "Máximo 80 letras"), verse: text(60) })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const db = getPrisma();
  const same = await db.youthMotto.findFirst({ where: { phrase: { equals: parsed.data.phrase, mode: "insensitive" } } });
  if (same) return { error: "Esa frase ya está en la lista. Vota por ella." };
  await db.youthMotto.create({ data: { ...parsed.data, authorId: team.id } });
  refresh();
  return { ok: "Frase agregada. Ahora puedes votarla." };
}

const localDate = z.string().regex(/^2027-\d{2}-\d{2}T\d{2}:\d{2}$/, "Elige fecha y hora de 2027");
const proposal = z.object({
  id: id.optional(),
  /** Versión que la persona abrió, para no pisar lo que otro guardó mientras tanto. */
  version: z.coerce.date().optional(),
  title: z.string().trim().min(3, "Escribe el nombre del evento").max(120),
  type: z.enum(Object.keys(TYPE_LABEL) as [keyof typeof TYPE_LABEL]),
  startsAt: localDate,
  endsAt: localDate,
  timeConfirmed: z.literal("on").optional(),
  theme: text(160),
  goal: text(600),
  lead: text(120),
  place: text(120),
  preacher: text(120),
  worship: text(120),
  note: text(500),
});

export async function saveProposal(form: FormData): Promise<FormState> {
  const team = await requireReviewer();
  const parsed = proposal.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id: eventId, version, ...d } = parsed.data;
  const startsAt = fromLocalInput(d.startsAt);
  const endsAt = fromLocalInput(d.endsAt);
  if (endsAt <= startsAt) return { error: "El evento debe terminar después de empezar" };
  const data = { ...d, startsAt, endsAt, timeConfirmed: Boolean(d.timeConfirmed), editedAt: new Date(), editedById: team.id };
  const db = getPrisma();

  if (!eventId) {
    // Los STAMS se ajustan en el panel; 20 es lo que vale un culto.
    await db.youthEvent.create({ data: { ...data, id: `nuevo-${randomUUID().slice(0, 8)}`, stams: 20 } });
  } else {
    const before = await db.youthEvent.findUnique({ where: { id: eventId }, select: { title: true } });
    const saved = await db.youthEvent.updateMany({
      where: { id: eventId, updatedAt: version },
      // La explicación del título solo sirve para el título que explica.
      data: before?.title === d.title ? data : ({ ...data, titleMeaning: null } satisfies Prisma.YouthEventUncheckedUpdateManyInput),
    });
    if (saved.count === 0) return { error: "Alguien cambió este evento mientras escribías. Copia lo tuyo, ciérralo y ábrelo de nuevo." };
  }
  refresh();
  return { ok: "Guardado" };
}
