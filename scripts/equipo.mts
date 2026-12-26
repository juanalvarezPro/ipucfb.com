/**
 * Invita a alguien al panel (o le renueva la clave si ya existe):
 *   pnpm jovenes:equipo correo@ejemplo.com "Nombre" [DIRECTIVA|AUXILIAR]
 * Imprime un enlace de un solo uso que vence en 7 días. No envía nada.
 */
import { createHash, randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const [rawEmail, name, role = "DIRECTIVA"] = process.argv.slice(2);
if (!rawEmail?.includes("@") || !name || (role !== "DIRECTIVA" && role !== "AUXILIAR")) {
  console.error('Uso: pnpm jovenes:equipo correo@ejemplo.com "Nombre" [DIRECTIVA|AUXILIAR]');
  process.exit(1);
}
const email = rawEmail.trim().toLowerCase();
const token = randomBytes(32).toString("base64url");
const invite = {
  inviteHash: createHash("sha256").update(token).digest("hex"),
  inviteExpiresAt: new Date(Date.now() + 7 * 86_400_000),
};

const prisma = new PrismaClient();
await prisma.youthTeamMember.upsert({
  where: { email },
  create: { email, name, role, ...invite },
  update: { name, role, ...invite },
});
await prisma.$disconnect();

const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://ipucfb.com";
console.log(`${name} (${role}) → ${site}/jovenes/equipo/activar?t=${token}`);
