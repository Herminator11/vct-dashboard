import { NextResponse, type NextRequest } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ensureFreshDirectory, seedPartners, toDirectoryTeam } from "@/lib/teamDirectory";
import { normalizeTeamName } from "@/utils/findTeam";
import type { Region } from "@/types";

const PAGE_SIZE = 50;
const REGIONS: Region[] = ["Americas", "EMEA", "Pacific", "China", "International"];

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const where: Prisma.TeamWhereInput = {};

  const region = params.get("region");
  if (region) {
    if (!REGIONS.includes(region as Region)) {
      return NextResponse.json({ error: "Ungültige Region" }, { status: 400 });
    }
    where.region = region;
  }

  const q = normalizeTeamName(params.get("q") ?? "");
  if (q.length >= 2) where.normalizedName = { contains: q };

  if (params.get("partner") === "1") where.isPartner = true;

  const pageParam = Number.parseInt(params.get("page") ?? "1", 10);
  const page = Number.isFinite(pageParam) && pageParam >= 1 ? Math.min(pageParam, 1000) : 1;

  try {
    // Leere Tabelle: Partnerteams sofort anlegen (48 INSERTs), damit schon die erste Antwort sie enthält
    if ((await prisma.team.count()) === 0) await seedPartners();
    // Der volle Refresh läuft im Hintergrund und wird nie abgewartet
    ensureFreshDirectory();

    const [rows, total, openTeams] = await Promise.all([
      prisma.team.findMany({
        where,
        orderBy: [{ isPartner: "desc" }, { normalizedName: "asc" }],
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
      prisma.team.count({ where }),
      prisma.team.count({ where: { isPartner: false } }),
    ]);
    return NextResponse.json({
      teams: rows.map(toDirectoryTeam),
      total,
      page,
      directoryReady: openTeams > 0,
    });
  } catch {
    return NextResponse.json({ error: "Fehler beim Laden des Teamverzeichnisses" }, { status: 500 });
  }
}
