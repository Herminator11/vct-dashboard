import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { SignJWT } from "jose";
import { getJwtSecret, hashPassword, isHashed, verifyPassword } from "@/lib/auth";

export async function POST(request: Request) {
  const { username, password } = await request.json();

  if (!username || !password) {
    return NextResponse.json({ success: false, message: "Felder fehlen" }, { status: 400 });
  }

  try {
    const secret = getJwtSecret();

    // User suchen
    let user = await prisma.user.findUnique({
      where: { email: username },
    });

    if (!user) {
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