import { jwtVerify } from "jose";
import { getJwtSecret } from "@/lib/auth";

// JWT aus Header lesen und verifizieren
export async function getUserId(request: Request): Promise<string | null> {
  const auth = request.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return null;
  const secret = getJwtSecret();
  try {
    const token = auth.slice(7);
    const { payload } = await jwtVerify(token, secret);
    return payload.userId as string;
  } catch {
    return null;
  }
}
