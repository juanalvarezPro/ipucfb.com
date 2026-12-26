import "server-only";
import { OPTIONS, type Option } from "@/config/youth";
import { getPrisma } from "@/lib/prisma";
import type { YouthTeamRole } from "@prisma/client";

const label = (options: readonly Option[], v: string | null) => (v ? (options.find((o) => o.value === v)?.label ?? v) : null);
const labels = (options: readonly Option[], v: string[]) => v.map((x) => label(options, x)).join(", ") || null;
const dateOnly = new Intl.DateTimeFormat("es-CO", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });

/** Todo lo que muestra el panel. Lo confidencial solo sale del servidor para la directiva. */
export async function getPanel(role: YouthTeamRole) {
  const db = getPrisma();
  const [events, accounts, balances, registrations, rewards, given] = await Promise.all([
    db.youthEvent.findMany({ orderBy: { startsAt: "asc" }, include: { _count: { select: { checkIns: true } } } }),
    db.youthAccount.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        whatsapp: true,
        checkIns: { orderBy: { arrivedAt: "desc" }, select: { id: true, eventId: true, arrivedAt: true, arrival: true, source: true } },
      },
    }),
    db.youthStamEntry.groupBy({ by: ["accountId"], _sum: { amount: true } }),
    db.youthRegistration.findMany({ orderBy: { createdAt: "asc" } }),
    db.youthReward.findMany({ where: { active: true }, orderBy: { cost: "asc" } }),
    db.youthStamEntry.aggregate({ where: { amount: { gt: 0 } }, _sum: { amount: true } }),
  ]);

  const balance = new Map(balances.map((b) => [b.accountId, b._sum.amount ?? 0]));
  // Si alguien llenó la encuesta dos veces, vale la última.
  const survey = new Map(registrations.map((r) => [r.whatsapp, r]));

  const surveyRows = (r: (typeof registrations)[number]) => {
    const rows: [string, string | null][] = [
      ["Le dicen", r.nickname],
      ["Nació", dateOnly.format(r.birthDate)],
      ["Acudiente", r.guardianName && [r.guardianName, r.guardianRelation, r.guardianPhone && `+${r.guardianPhone}`].filter(Boolean).join(" · ")],
      ["Barrio", r.neighborhood],
      ["Ocupación", [label(OPTIONS.occupation, r.occupation), r.institution, r.grade].filter(Boolean).join(" · ") || null],
      ["Instagram", r.instagram && `@${r.instagram}`],
      ["En la iglesia", label(OPTIONS.timeInChurch, r.timeInChurch)],
      ["Bautizado", label(OPTIONS.baptized, r.baptized)],
      ["Espíritu Santo", label(OPTIONS.holySpirit, r.holySpirit)],
      ["Talentos", [labels(OPTIONS.talents, r.talents), r.instrument].filter(Boolean).join(" · ") || null],
      ["Quiere servir en", labels(OPTIONS.wantsToServe, r.wantsToServe)],
      ["Le interesa", labels(OPTIONS.topics, r.topics)],
      ["Actividades", labels(OPTIONS.activities, r.activities)],
      ["Viernes", label(OPTIONS.fridayAvailable, r.fridayAvailable)],
      ["Sueña con", r.dreams],
      ["Autoriza fotos", r.imageConsent ? "Sí" : "No"],
    ];
    if (role === "DIRECTIVA") rows.push(["Petición de oración", r.prayerRequest], ["Para los líderes", r.forLeaders]);
    return rows.filter((x): x is [string, string] => Boolean(x[1]));
  };

  const people = accounts.map((a) => {
    const r = survey.get(a.whatsapp);
    return { key: a.id, accountId: a.id as string | null, name: a.name, whatsapp: a.whatsapp, balance: balance.get(a.id) ?? 0, checkIns: a.checkIns, survey: r ? surveyRows(r) : null };
  });
  const withAccount = new Set(accounts.map((a) => a.whatsapp));
  for (const r of survey.values()) {
    if (withAccount.has(r.whatsapp)) continue;
    people.push({ key: r.id, accountId: null, name: `${r.firstName} ${r.lastName}`, whatsapp: r.whatsapp, balance: 0, checkIns: [], survey: surveyRows(r) });
  }

  return { events, people, rewards, surveys: survey.size, accounts: accounts.length, given: given._sum.amount ?? 0 };
}

export type Panel = Awaited<ReturnType<typeof getPanel>>;
export type PanelEvent = Panel["events"][number];
export type Person = Panel["people"][number];
