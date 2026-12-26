"use server";

import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/components/stamina/form";
import { normalizePhone } from "@/lib/phone";
import { getPrisma } from "@/lib/prisma";
import { consumePendingScan } from "@/lib/stamina/checkin";
import { hashSecret } from "@/lib/stamina/crypto";
import { LOCKED_MESSAGE, checkLogin } from "@/lib/stamina/login";
import { closeSession, openSession } from "@/lib/stamina/session";

const pin = z.string().regex(/^\d{6}$/, "El PIN son 6 números");
const signup = z.object({
  name: z.string().trim().min(3, "Escribe tu nombre y apellido").max(80),
  whatsapp: z.string(),
  pin,
  consent: z.literal("on", { message: "Necesitamos tu autorización para guardar tus datos" }),
});
const login = z.object({ whatsapp: z.string(), pin });

const BAD_PHONE = "Ese WhatsApp no parece válido. Ej: 300 123 4567";

/** Abre la sesión y, si venía de escanear el QR, registra su llegada. */
async function enter(account: { id: string; name: string; whatsapp: string }): Promise<never> {
  await openSession("account", account.id);
  const result = await consumePendingScan(account);
  redirect(result ? `/jovenes/cuenta?qr=${result}` : "/jovenes/cuenta");
}

export async function createAccount(_: FormState, form: FormData): Promise<FormState> {
  const parsed = signup.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const whatsapp = normalizePhone(parsed.data.whatsapp);
  if (!whatsapp) return { error: BAD_PHONE };

  let account;
  try {
    account = await getPrisma().youthAccount.create({
      data: { name: parsed.data.name, whatsapp, pinHash: await hashSecret(parsed.data.pin), dataConsentAt: new Date() },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "Ese WhatsApp ya tiene cuenta. Entra con tu PIN." };
    }
    console.error("[stamina] createAccount", error);
    return { error: "No pudimos crear tu cuenta. Intenta de nuevo en un momento." };
  }
  return enter(account);
}

export async function loginAccount(_: FormState, form: FormData): Promise<FormState> {
  const parsed = login.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const whatsapp = normalizePhone(parsed.data.whatsapp);
  if (!whatsapp) return { error: BAD_PHONE };

  const account = await getPrisma().youthAccount.findUnique({ where: { whatsapp } });
  const result = await checkLogin("account", account && { ...account, hash: account.pinHash }, parsed.data.pin);
  if (result === "locked") return { error: LOCKED_MESSAGE };
  if (result === "bad" || !account) return { error: "WhatsApp o PIN incorrecto. Si lo olvidaste, pídele al equipo uno nuevo." };
  return enter(account);
}

export async function logoutAccount() {
  await closeSession("account");
  redirect("/jovenes/entrar");
}
