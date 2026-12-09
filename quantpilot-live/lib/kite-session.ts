import { cookies } from "next/headers";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const COOKIE_NAME = "qp_kite_session";

function encryptionKey() {
  const raw = process.env.APP_ENCRYPTION_KEY || "";
  if (!/^[a-fA-F0-9]{64}$/.test(raw)) throw new Error("APP_ENCRYPTION_KEY must be 32 bytes encoded as 64 hex characters.");
  return Buffer.from(raw, "hex");
}

export function sealToken(token: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
}

export function unsealToken(value: string) {
  const packed = Buffer.from(value, "base64url");
  if (packed.length < 29) throw new Error("Invalid encrypted Kite session.");
  const iv = packed.subarray(0, 12);
  const tag = packed.subarray(12, 28);
  const encrypted = packed.subarray(28);
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
}

export async function getKiteAccessToken() {
  const value = cookies().get(COOKIE_NAME)?.value;
  if (!value) return null;
  try { return unsealToken(value); } catch { return null; }
}

export const kiteSessionCookie = COOKIE_NAME;
