import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { jwtVerify } from "jose";
import { getJwtSecret } from "@/lib/auth";
import { VCT_TEAMS } from "@/constants/teams";

// JWT aus Header lesen und verifizieren
async function getUserId(request: Request): Promise<string | null> {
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

// GET: Ist dieses Team favorisiert?
export async function GET(
  request: Request,
  { params }: { params: Promise<{ teamId: string }> }
) {
  const { teamId } = await params;
  const userId = await getUserId(request);

  if (!userId) {
    return NextResponse.json({ isFavorite: false });
  }

  try {
    const favorite = await prisma.favoriteTeam.findUnique({
      where: { userId_teamId: { userId, teamId } },
    });
    return NextResponse.json({ isFavorite: !!favorite });
  } catch (error) {
    return NextResponse.json({ isFavorite: false });
  }
}

// POST: Favorit toggeln
export async function POST(
  request: Request,
  { params }: { params: Promise<{ teamId: string }> }
) {
  const { teamId } = await params;
  const userId = await getUserId(request);

  if (!userId) {
    return NextResponse.json(
      { error: "Nicht eingeloggt" },
      { status: 401 }
    );
  }

  if (!VCT_TEAMS.some((team) => team.id === teamId)) {
    return NextResponse.json({ error: "Unbekanntes Team" }, { status: 400 });
  }

  try {
    const existing = await prisma.favoriteTeam.findUnique({
      where: { userId_teamId: { userId, teamId } },
    });

    if (existing) {
      await prisma.favoriteTeam.delete({ where: { id: existing.id } });
      return NextResponse.json({ isFavorite: false, message: "Entfernt" });
    } else {
      await prisma.favoriteTeam.create({ data: { userId, teamId } });
      return NextResponse.json({ isFavorite: true, message: "Hinzugefügt" });
    }
  } catch (error) {
    console.error("Fehler:", error);
    return NextResponse.json({ error: "Serverfehler" }, { status: 500 });
  }
}