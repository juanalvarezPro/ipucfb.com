/** Fechas en hora de Colombia (UTC−5 todo el año). Sirve en servidor y cliente. */
const TZ = "America/Bogota";
const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("es-CO", { timeZone: TZ, ...o });

const day = fmt({ weekday: "short", day: "numeric" });
const long = fmt({ weekday: "long", day: "numeric", month: "long" });
const time = fmt({ hour: "numeric", minute: "2-digit", hour12: true });
const month = fmt({ month: "long" });

export const formatDay = (d: Date) => day.format(d).replace(",", "");
export const formatLong = (d: Date) => long.format(d);
export const formatTime = (d: Date) => time.format(d);
export const formatMonth = (d: Date) => month.format(d);

/** Valor para <input type="datetime-local"> en hora de Colombia. */
export const toLocalInput = (d: Date) => new Date(d.getTime() - 5 * 3_600_000).toISOString().slice(0, 16);
export const fromLocalInput = (v: string) => new Date(`${v}:00-05:00`);
