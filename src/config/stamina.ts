import type { YouthEventStatus, YouthEventType, YouthStamReason } from "@prisma/client";

/** Textos y valores de STAMINA que comparten la cuenta del joven y el panel. */

export const REASON_LABEL: Record<YouthStamReason, string> = {
  ATTENDANCE: "Asistencia",
  EARLY: "Llegó temprano a orar",
  STREAK: "Racha de 4 cultos seguidos",
  SERVE: "Sirvió en un culto",
  FRIEND: "Trajo un amigo nuevo",
  TALENT: "Presentó su talento",
  WEEK: "Semana del joven completa",
  ADJUST: "Ajuste del equipo",
  REDEEM: "Canje en la tienda",
};

/** Bonos que da el equipo a mano; el resto los calcula el sistema al escanear. */
export const MANUAL_BONUS = { SERVE: 25, FRIEND: 30, TALENT: 25, WEEK: 30 } as const;

export const TYPE_LABEL: Record<YouthEventType, string> = {
  CULTO: "Culto",
  MACRO: "Evento macro",
  CAMPAMENTO: "Campamento",
  AYUNO: "Ayuno",
  REJUV: "ReJuv 2.0",
  CHECKPOINT: "CHECKPOINT",
  SEMANA: "Semana del joven",
  INTERCAMBIO: "Intercambio",
  EVANGELISMO: "Evangelismo",
};

export const STATUS_LABEL: Record<YouthEventStatus, string> = {
  CONFIRMED: "Confirmado",
  PROPOSED: "Propuesto",
  PENDING: "Por confirmar",
  CANCELLED: "Cancelado",
};

export const SERIES = [
  { id: "encendidos", name: "Encendidos", months: "Enero – marzo" },
  { id: "resistencia", name: "Resistencia", months: "Abril – junio" },
  { id: "servicio", name: "Servicio", months: "Julio – septiembre" },
  { id: "permanecer", name: "Permanecer", months: "Octubre – diciembre" },
] as const;

/** Festivos de Colombia 2027, para el calendario del equipo. */
export const HOLIDAYS: Record<string, string> = {
  "2027-01-01": "Año Nuevo",
  "2027-01-11": "Reyes Magos",
  "2027-03-22": "San José",
  "2027-03-25": "Jueves Santo",
  "2027-03-26": "Viernes Santo",
  "2027-05-01": "Día del Trabajo",
  "2027-05-10": "Ascensión",
  "2027-05-31": "Corpus Christi",
  "2027-06-07": "Sagrado Corazón",
  "2027-07-05": "San Pedro y San Pablo",
  "2027-07-12": "Virgen de Chiquinquirá",
  "2027-07-20": "Independencia",
  "2027-08-07": "Batalla de Boyacá",
  "2027-08-16": "Asunción",
  "2027-10-18": "Día de la Raza",
  "2027-11-01": "Todos los Santos",
  "2027-11-15": "Independencia de Cartagena",
  "2027-12-08": "Inmaculada Concepción",
  "2027-12-25": "Navidad",
};

/**
 * Paletas que vota el equipo. `colors`: fondo, texto, principal y acento.
 * Cada una tiene su logo en `public/brand/stamina/paletas/<id>.svg`.
 */
export const PALETTES = [
  {
    id: "brasa",
    name: "Brasa",
    idea: "Fuego y carbón. Es la que usa la página hoy.",
    colors: [{ name: "Carbón", hex: "#141210" }, { name: "Hueso", hex: "#F5EFE6" }, { name: "Fuego", hex: "#E8541E" }, { name: "Moneda", hex: "#F6B331" }],
  },
  {
    id: "electrica",
    name: "Eléctrica",
    idea: "Azul de noche con verde de alto voltaje.",
    colors: [{ name: "Noche", hex: "#10183A" }, { name: "Hielo", hex: "#F2F5FF" }, { name: "Voltaje", hex: "#4C7DFF" }, { name: "Lima", hex: "#C6F135" }],
  },
  {
    id: "arcade",
    name: "Arcade",
    idea: "Máquina de videojuegos: morado, rosado y turquesa.",
    colors: [{ name: "Uva", hex: "#2B1650" }, { name: "Neblina", hex: "#F6EEFF" }, { name: "Neón", hex: "#FF4F9A" }, { name: "Turquesa", hex: "#35E0D0" }],
  },
  {
    id: "campamento",
    name: "Campamento",
    idea: "Bosque, fogata y sol.",
    colors: [{ name: "Bosque", hex: "#12372A" }, { name: "Crema", hex: "#F7EFD9" }, { name: "Fogata", hex: "#FF7A59" }, { name: "Sol", hex: "#FFD25E" }],
  },
  {
    id: "amanecer",
    name: "Amanecer",
    idea: "La única de fondo claro: cielo, tinta y naranja.",
    colors: [{ name: "Cielo", hex: "#DDEFFA" }, { name: "Tinta", hex: "#12263A" }, { name: "Azul", hex: "#0B6FB8" }, { name: "Naranja", hex: "#F26B21" }],
  },
] as const;

/** Para que el equipo pida su idea de logo a la IA que use. */
export const LOGO_PROMPT =
  "Diseña un logo para un ministerio juvenil cristiano llamado STAMINA. Significa resistencia: una fe que no se apaga. Estilo: [videojuego, deportivo, urbano…]. Idea central: [llama, batería, corona…]. Máximo tres colores planos, fondo liso, sin degradados. Que se lea en una camiseta y en un ícono pequeño. La palabra debe decir exactamente STAMINA.";

/** Último día para que el equipo vote y responda en el calendario. */
export const TEAM_DEADLINE = "2 de enero";
