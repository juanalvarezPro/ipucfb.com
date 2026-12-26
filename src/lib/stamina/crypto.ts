import "server-only";
import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

export const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");
export const newToken = () => randomBytes(32).toString("base64url");

const derive = (secret: string, salt: Buffer) =>
  new Promise<Buffer>((ok, fail) => scrypt(secret, salt, 32, (e, key) => (e ? fail(e) : ok(key))));

export async function hashSecret(secret: string) {
  const salt = randomBytes(16);
  return `${salt.toString("base64url")}.${(await derive(secret, salt)).toString("base64url")}`;
}

export async function verifySecret(secret: string, stored: string) {
  const [salt, key] = stored.split(".").map((p) => Buffer.from(p, "base64url"));
  return timingSafeEqual(await derive(secret, salt), key);
}

function hmac(value: string) {
  const secret = process.env.STAMINA_SECRET;
  if (!secret || secret.length < 32) throw new Error("STAMINA_SECRET no está configurada (mínimo 32 caracteres)");
  return createHmac("sha256", secret).update(value).digest("base64url").slice(0, 22);
}

const sign = (kind: string, value: string) => `${value}.${hmac(`${kind}:${value}`)}`;
function unsign(kind: string, token: string): string | null {
  const [value, mac] = token.split(".");
  if (!value || !mac) return null;
  const good = Buffer.from(hmac(`${kind}:${value}`));
  const got = Buffer.from(mac);
  return good.length === got.length && timingSafeEqual(good, got) ? value : null;
}

/* ── QR único: cambia solo cada 30 s, así una foto reenviada no sirve ── */

export const QR_STEP_MS = 30_000;
/** Se aceptan el código actual y los dos anteriores (60–90 s para abrirlo). */
const QR_TOLERANCE = 2;

export const qrToken = (now: Date) => sign("qr", Math.floor(now.getTime() / QR_STEP_MS).toString(36));

export function isFreshQr(token: string, now: Date) {
  const value = unsign("qr", token);
  if (!value) return false;
  const age = Math.floor(now.getTime() / QR_STEP_MS) - parseInt(value, 36);
  return age >= 0 && age <= QR_TOLERANCE;
}

/* ── Escaneo pendiente: guarda la hora de llegada mientras crea la cuenta ── */

export const SCAN_TTL_S = 20 * 60;
export const scanToken = (at: Date) => sign("scan", at.getTime().toString(36));

export function readScan(token: string | undefined, now: Date): Date | null {
  const value = token ? unsign("scan", token) : null;
  if (!value) return null;
  const at = new Date(parseInt(value, 36));
  return now.getTime() - at.getTime() <= SCAN_TTL_S * 1000 ? at : null;
}

/* ── Pase del calendario: el equipo entra solo con su correo ── */

export const PASS_TTL_S = 60 * 86_400;
export const calendarPass = (teamId: string, now: Date) => sign("calendario", `${teamId}~${(now.getTime() + PASS_TTL_S * 1000).toString(36)}`);

export function readCalendarPass(token: string | undefined, now: Date): string | null {
  const [teamId, expires] = (token ? unsign("calendario", token) : null)?.split("~") ?? [];
  return teamId && parseInt(expires, 36) > now.getTime() ? teamId : null;
}
