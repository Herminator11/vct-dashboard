import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { SignJWT } from "jose";

const SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "vct-dashboard-secret-key-change-in-production"
);

export async function POST(request: Request) {
  const { username, password } = await request.json();

  if (!username || !password) {
    return NextResponse.json({ success: false, message: "Felder fehlen" }, { status: 400 });
  }

  try {
    // User suchen
    let user = await prisma.user.findUnique({
      where: { email: username },
    });

    if (!user) {
      // Neuen User anlegen
      user = await prisma.user.create({
        data: {
          email: username,
          password: password, // In Produktion: bcrypt verwenden!
          name: username,
        },
      });
    } else if (user.password !== password) {
      return NextResponse.json(
        { success: false, message: "Falsches Passwort!" },
        { status: 401 }
      );
    }

    // JWT generieren
    const token = await new SignJWT({ userId: user.id, email: user.email })
      .setProtectedHeader({ alg: "HS256" })
      .setExpirationTime("7d")
      .sign(SECRET);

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