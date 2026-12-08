import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserId } from "@/lib/session";
import { buildFavoriteTeams } from "@/lib/favorites";
import { seedPartners, toDirectoryTeam } from "@/lib/teamDirectory";

// GET: Alle Favoriten des angemeldeten Nutzers als Verzeichnisteams
export async function GET(request: Request) {
  const userId = await getUserId(request);
  if (!userId) {
    return NextResponse.json({ error: "Nicht eingeloggt" }, { status: 401 });
  }

  try {
    // Alte Favoriten ohne teamName lösen sich über die Partnerzeilen auf, auch beim ersten Besuch
    await seedPartners();
    const favorites = await prisma.favoriteTeam.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      select: { teamId: true, teamName: true },
    });
    const rows = await prisma.team.findMany({ where: { id: { in: favorites.map((f) => f.teamId) } } });
    return NextResponse.json({ teams: buildFavoriteTeams(favorites, rows.map(toDirectoryTeam)) });
  } catch (error) {
    console.error("Fehler beim Laden der Favoriten:", error);
    return NextResponse.json({ error: "Serverfehler" }, { status: 500 });
  }
}
