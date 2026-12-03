import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt) as (password: string, salt: string, keylen: number) => Promise<Buffer>;

// Kein Fallback: ohne JWT_SECRET dürfen keine Tokens ausgestellt oder akzeptiert werden.
export function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET ist nicht gesetzt (siehe README)");
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const hash = await scryptAsync(password, salt, 64);
  return `scrypt:${salt}:${hash.toString("hex")}`;
}

export function isHashed(stored: string): boolean {
  return /^scrypt:[0-9a-f]{32}:[0-9a-f]{128}$/.test(stored);
}

// Alte Klartext-Einträge werden noch akzeptiert und beim Login gehasht.
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  if (!isHashed(stored)) return password === stored;
  const [, salt, hex] = stored.split(":");
  return timingSafeEqual(await scryptAsync(password, salt, 64), Buffer.from(hex, "hex"));
}
