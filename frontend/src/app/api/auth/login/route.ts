import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { SignJWT } from "jose";
import { rateLimited, resetLimit } from "@/lib/rateLimit";
import { getJwtSecret, hashPassword, isHashed, verifyPassword } from "@/lib/auth";

const MAX_BODY_BYTES = 4096;

function fail(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status });
}

function tooMany() {
  return NextResponse.json(
    { success: false, message: "Zu viele Versuche. Bitte kurz warten." },
    { status: 429, headers: { "Retry-After": "60" } },
  );
}

// Liest höchstens `max` Bytes, auch wenn Content-Length fehlt
async function readLimited(request: Request, max: number): Promise<string | null> {
  const reader = request.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export async function POST(request: Request) {
  // Gesamtlimit: Es gibt keine vertrauenswürdige Client-Adresse (kein Proxy davor)
  if (rateLimited("login:all", 60)) return tooMany();

  const raw = await readLimited(request, MAX_BODY_BYTES);
  if (raw === null) return fail("Anfrage zu groß", 413);

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail("Ungültige Eingabe", 400);
  }

  const { username, password } = (body ?? {}) as { username?: unknown; password?: unknown };
  if (
    typeof username !== "string" ||
    typeof password !== "string" ||
    !username ||
    !password ||
    username.length > 64 ||
    password.length > 128
  ) {
    return fail("Ungültige Eingabe", 400);
  }

  // Vor der Passwortprüfung zählen, damit parallele Versuche das Limit nicht umgehen
  const userKey = `login:user:${username}`;
  if (rateLimited(userKey, 10)) return tooMany();

  try {
    const secret = getJwtSecret();

    // User suchen
    let user = await prisma.user.findUnique({
      where: { email: username },
    });

    if (!user) {
      // Mindestlänge nur für neue Konten, damit bestehende weiter funktionieren
      if (password.length < 8) {
        return fail("Neues Konto: Passwort braucht mindestens 8 Zeichen", 400);
      }
      if (rateLimited("register:all", 5)) return tooMany();

      // Neuen User anlegen
      user = await prisma.user.create({
        data: {
          email: username,
          password: await hashPassword(password),
          name: username,
        },
      });
    } else if (!(await verifyPassword(password, user.password))) {
      return NextResponse.json(
        { success: false, message: "Falsches Passwort!" },
        { status: 401 }
      );
    }

    resetLimit(userKey);

    if (!isHashed(user.password)) {
      await prisma.user.update({
        where: { id: user.id },
        data: { password: await hashPassword(password) },
      });
    }

    // JWT generieren
    const token = await new SignJWT({ userId: user.id, email: user.email })
      .setProtectedHeader({ alg: "HS256" })
      .setExpirationTime("7d")
      .sign(secret);

    return NextResponse.json({
      success: true,
      message: user ? "Login erfolgreich!" : "Konto erstellt!",
      user: { username: user.name || user.email, email: user.email },
      token,
    });
  } catch (error) {
    console.error("Login Fehler:", error);
    return NextResponse.json({ success: false, message: "Serverfehler" }, { status: 500 });
  }
}