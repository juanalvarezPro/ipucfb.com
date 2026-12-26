import "server-only";
import { getPrisma } from "@/lib/prisma";
import { hashSecret, verifySecret } from "./crypto";

const MAX_FAILS = 5;
const LOCK_MIN = 15;

type Locked = { id: string; failedLogins: number; lockedUntil: Date | null };

/** Hash señuelo: tarda igual si la cuenta no existe, para no delatar quién tiene una. */
let decoy: Promise<string> | undefined;

/**
 * Comprueba PIN o contraseña con bloqueo: 5 fallos = 15 minutos.
 * El intento se cuenta ANTES de verificar, para que muchos a la vez no se salten el límite.
 */
export async function checkLogin(
  kind: "account" | "team",
  user: (Locked & { hash: string | null }) | null,
  secret: string,
): Promise<"ok" | "bad" | "locked"> {
  if (!user?.hash) {
    await verifySecret(secret, await (decoy ??= hashSecret("señuelo")));
    return "bad";
  }
  if (user.lockedUntil && user.lockedUntil > new Date()) return "locked";

  const update = (data: { failedLogins: number | { increment: number }; lockedUntil?: Date | null }) =>
    kind === "account"
      ? getPrisma().youthAccount.update({ where: { id: user.id }, data, select: { failedLogins: true } })
      : getPrisma().youthTeamMember.update({ where: { id: user.id }, data, select: { failedLogins: true } });

  const { failedLogins } = await update({ failedLogins: { increment: 1 } });
  if (failedLogins <= MAX_FAILS && (await verifySecret(secret, user.hash))) {
    await update({ failedLogins: 0, lockedUntil: null });
    return "ok";
  }
  if (failedLogins >= MAX_FAILS) {
    await update({ failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MIN * 60_000) });
    return "locked";
  }
  return "bad";
}

export const LOCKED_MESSAGE = `Demasiados intentos. Espera ${LOCK_MIN} minutos.`;
