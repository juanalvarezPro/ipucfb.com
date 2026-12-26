/**
 * Carga el cronograma y la tienda desde el JSON del equipo:
 *   pnpm jovenes:cronograma ruta/al/cronograma.json
 * Solo agrega lo que falta: lo que ya se editó en el panel no se toca.
 * El JSON NO va en el repo (es público y los títulos son sorpresa).
 */
import { readFileSync } from "node:fs";
import { PrismaClient, type Prisma, type YouthEventStatus, type YouthEventType } from "@prisma/client";

type Evento = {
  id: string; fecha: string; fin?: string; tipo: string; titulo: string; tema?: string; serie?: string;
  formato?: string; enfoque?: string[]; versiculo?: string; versiculo_url?: string; nota?: string;
  predica?: string; alabanza?: string; macro?: boolean; destacado?: boolean; estado: string;
  stams: number; stams_bonus?: string; objetivo?: string; significado?: string;
};
type Cronograma = {
  eventos: Evento[];
  lemas?: { frase: string; versiculo?: string }[];
  reto: { multiplicadores: { evento: string; x?: number }[]; tienda: { premio: string; stams: number }[] };
};

const file = process.argv[2];
if (!file) {
  console.error("Uso: pnpm jovenes:cronograma ruta/al/cronograma.json");
  process.exit(1);
}
const data = JSON.parse(readFileSync(file, "utf8")) as Cronograma;

/** Inicio y fin por tipo. `ok: false` = la hora no está en el cronograma: hay que confirmarla en el panel. */
const HOURS: Record<string, { from: string; to: string; ok: boolean }> = {
  culto: { from: "19:00", to: "21:00", ok: true },
  ayuno: { from: "08:00", to: "12:00", ok: true },
  checkpoint: { from: "19:00", to: "20:30", ok: true },
  rejuv: { from: "19:00", to: "22:00", ok: false },
  macro: { from: "14:00", to: "18:00", ok: false },
  "macro-vigilia": { from: "21:00", to: "05:00", ok: false },
  campamento: { from: "08:00", to: "16:00", ok: false },
  semana: { from: "19:00", to: "21:00", ok: false },
  intercambio: { from: "19:00", to: "21:00", ok: false },
  evangelismo: { from: "14:00", to: "18:00", ok: false },
};
const STATUS: Record<string, YouthEventStatus> = { confirmado: "CONFIRMED", propuesto: "PROPOSED", "por confirmar": "PENDING" };

const at = (date: string, time: string) => new Date(`${date}T${time}:00-05:00`);

function toRow(e: Evento): Prisma.YouthEventCreateManyInput {
  const h = HOURS[e.id] ?? HOURS[e.tipo];
  const status = STATUS[e.estado];
  if (!h || !status) throw new Error(`Evento ${e.id}: tipo «${e.tipo}» o estado «${e.estado}» desconocido`);
  // «+15 si llegas temprano a orar» → 15
  const early = Number(/\+(\d+) si llegas temprano/.exec(e.stams_bonus ?? "")?.[1] ?? 0);
  return {
    id: e.id,
    type: e.tipo.toUpperCase() as YouthEventType,
    status,
    format: e.formato,
    series: e.serie,
    title: e.titulo,
    titleMeaning: e.significado,
    theme: e.tema,
    goal: e.objetivo,
    focus: e.enfoque ?? [],
    verse: e.versiculo,
    verseUrl: e.versiculo_url,
    note: e.nota || null,
    preacher: e.predica || null,
    worship: e.alabanza || null,
    featured: Boolean(e.macro || e.destacado),
    startsAt: at(e.fecha, h.from),
    endsAt: at(e.fin ?? e.fecha, h.to),
    timeConfirmed: h.ok,
    stams: e.stams,
    earlyBonus: early,
  };
}

const rows = data.eventos.flatMap((e): Prisma.YouthEventCreateManyInput[] => {
  const row = toRow(e);
  if (e.tipo === "semana") {
    // Tres cultos: miércoles y domingo son eventos propios; el viernes ya es el culto de jóvenes.
    return [
      { ...row, id: `${e.id}-mie`, endsAt: at(e.fecha, "21:00") },
      { ...row, id: `${e.id}-dom`, startsAt: at(e.fin!, "17:00"), endsAt: at(e.fin!, "19:00") },
    ];
  }
  return [row];
});

const semana = data.eventos.find((e) => e.tipo === "semana");
for (const r of rows) {
  const day = new Date(r.startsAt).toLocaleDateString("en-CA", { timeZone: "America/Bogota" });
  // El viernes de la Semana del joven vale lo mismo que los otros dos cultos.
  if (r.type === "CULTO" && semana && day > semana.fecha && day < semana.fin!) r.stams = semana.stams;
  // «Press Start»: ese día todo da doble. La asistencia ya viene doblada; falta el bono.
  const double = data.reto.multiplicadores.find((m) => m.x && r.title.startsWith(m.evento.split(" (")[0]));
  if (double) r.earlyBonus = (r.earlyBonus ?? 0) * double.x!;
}

const slug = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const prisma = new PrismaClient();
const events = await prisma.youthEvent.createMany({ data: rows, skipDuplicates: true });
const rewards = await prisma.youthReward.createMany({
  data: data.reto.tienda.map((t, order) => ({ id: slug(t.premio.split(":")[0]), title: t.premio, cost: t.stams, order })),
  skipDuplicates: true,
});
const mottos = await prisma.youthMotto.createMany({
  data: (data.lemas ?? []).map((l) => ({ phrase: l.frase, verse: l.versiculo })),
  skipDuplicates: true,
});
console.log(`Eventos nuevos: ${events.count} de ${rows.length} · Premios nuevos: ${rewards.count} de ${data.reto.tienda.length} · Lemas nuevos: ${mottos.count}`);
await prisma.$disconnect();
