import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserId } from "@/lib/session";
import { invalidId, isValidId } from "@/lib/upstream";
import { VCT_TEAMS } from "@/constants/teams";

// GET: Ist dieses Team favorisiert?
export async function GET(
  request: Request,
  { params }: { params: Promise<{ teamId: string }> }
) {
  const { teamId } = await params;
  if (!isValidId(teamId)) return invalidId();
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
  if (!isValidId(teamId)) return invalidId();
  const userId = await getUserId(request);

  if (!userId) {
    return NextResponse.json(
      { error: "Nicht eingeloggt" },
      { status: 401 }
    );
  }

  try {
    const existing = await prisma.favoriteTeam.findUnique({
      where: { userId_teamId: { userId, teamId } },
    });

    // Entfernen geht immer, auch wenn das Team inzwischen aus dem Verzeichnis verschwunden ist
    if (existing) {
      // deleteMany wirft nicht, wenn eine parallele Anfrage die Zeile schon gelöscht hat
      await prisma.favoriteTeam.deleteMany({ where: { id: existing.id } });
      return NextResponse.json({ isFavorite: false, message: "Entfernt" });
    }

    // Neu anlegen: Team muss im Verzeichnis oder unter den Partnern existieren; Name wird mitgespeichert
    const known = await prisma.team.findUnique({ where: { id: teamId }, select: { name: true } });
    const teamName = known?.name ?? VCT_TEAMS.find((team) => team.id === teamId)?.name;
    if (!teamName) {
      return NextResponse.json({ error: "Unbekanntes Team" }, { status: 400 });
    }
    try {
      await prisma.favoriteTeam.create({ data: { userId, teamId, teamName } });
    } catch (error) {
      // Parallele Anfrage war schneller: der Favorit existiert, das Ziel ist erreicht
      if ((error as { code?: string }).code !== "P2002") throw error;
    }
    return NextResponse.json({ isFavorite: true, message: "Hinzugefügt" });
  } catch (error) {
    console.error("Fehler:", error);
    return NextResponse.json({ error: "Serverfehler" }, { status: 500 });
  }
}