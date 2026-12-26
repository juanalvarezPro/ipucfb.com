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
