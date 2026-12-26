/**
 * Reglas del check-in STAMINA. Funciones puras, sin base de datos: se prueban
 * con `pnpm test`.
 */

const MIN = 60_000;

/** El evento se «desbloquea» una hora antes: es la oración en el altar. */
export const OPENS_BEFORE_MIN = 60;
/** Llegar temprano a orar = al menos 30 minutos antes. */
export const EARLY_BEFORE_MIN = 30;
/** Hasta aquí se cuenta como puntual; después queda registrado como tarde. */
export const GRACE_MIN = 15;
/** Cultos seguidos para ganar la racha, y lo que da. */
export const STREAK_LENGTH = 4;
export const STREAK_STAMS = 30;

export type Arrival = "EARLY" | "ON_TIME" | "LATE";
type Timed = { startsAt: Date; endsAt: Date };

export const opensAt = (e: Timed) => new Date(e.startsAt.getTime() - OPENS_BEFORE_MIN * MIN);

export const isOpen = (e: Timed, at: Date) => at >= opensAt(e) && at <= e.endsAt;

/** Evento abierto a esa hora; si hay dos, el que empieza más cerca. */
export function findOpenEvent<T extends Timed>(events: T[], at: Date): T | null {
  const distance = (e: T) => Math.abs(e.startsAt.getTime() - at.getTime());
  return events.filter((e) => isOpen(e, at)).sort((a, b) => distance(a) - distance(b))[0] ?? null;
}

export function arrivalFor(startsAt: Date, at: Date): Arrival {
  const minutes = (at.getTime() - startsAt.getTime()) / MIN;
  if (minutes <= -EARLY_BEFORE_MIN) return "EARLY";
  return minutes <= GRACE_MIN ? "ON_TIME" : "LATE";
}

/**
 * ¿Este culto completa una racha nueva?
 * `history`: cultos del más reciente (el de hoy) al más antiguo.
 * Los cultos ya premiados no vuelven a contar.
 */
export function completesStreak(history: { attended: boolean; streakPaid: boolean }[]): boolean {
  let run = 0;
  for (const c of history) {
    if (!c.attended || c.streakPaid) break;
    run++;
  }
  return run >= STREAK_LENGTH;
}
