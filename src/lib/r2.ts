import "server-only";
import { request } from "node:https";
import { AwsV4Signer } from "aws4fetch";

/**
 * Imágenes en Cloudflare R2. El bucket es compartido con otro proyecto:
 * aquí solo se escribe y se borra dentro de PREFIX.
 */
const PREFIX = "ipucfb/";

function env(name: "R2_ACCOUNT_ID" | "R2_ACCESS_KEY_ID" | "R2_SECRET_ACCESS_KEY" | "R2_BUCKET" | "R2_PUBLIC_URL") {
  const value = process.env[name];
  if (!value) throw new Error(`Falta ${name}`);
  return value;
}

async function send(method: "PUT" | "DELETE", key: string, body?: Buffer, headers: Record<string, string> = {}) {
  if (!key.startsWith(PREFIX) || key.includes("..")) throw new Error("Ruta de R2 fuera de la carpeta de la iglesia");
  const signed = await new AwsV4Signer({
    method,
    url: `https://${env("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com/${env("R2_BUCKET")}/${key}`,
    headers,
    accessKeyId: env("R2_ACCESS_KEY_ID"),
    secretAccessKey: env("R2_SECRET_ACCESS_KEY"),
    service: "s3",
    region: "auto",
  }).sign();
  // Con `fetch`, en Vercel el archivo salía sin Content-Length y R2 lo rechazaba (411).
  const status = await new Promise<number | undefined>((resolve, reject) => {
    const req = request(
      signed.url,
      { method, headers: { ...Object.fromEntries(signed.headers), "Content-Length": body?.byteLength ?? 0 }, timeout: 20_000 },
      (res) => res.resume().on("end", () => resolve(res.statusCode)).on("error", reject),
    );
    req.on("timeout", () => req.destroy(new Error("R2 no respondió a tiempo"))).on("error", reject).end(body);
  });
  if (!status || status < 200 || status > 299) throw new Error(`R2 respondió ${status} a ${method}`);
}

/** Sube la imagen y devuelve su dirección pública. */
export async function putImage(path: string, body: ArrayBuffer, contentType: string) {
  const key = PREFIX + path;
  await send("PUT", key, Buffer.from(body), { "Content-Type": contentType, "Cache-Control": "public, max-age=31536000, immutable" });
  return `${env("R2_PUBLIC_URL")}/${key}`;
}

export async function deleteImage(url: string) {
  const base = `${env("R2_PUBLIC_URL")}/`;
  if (url.startsWith(base)) await send("DELETE", url.slice(base.length));
}
