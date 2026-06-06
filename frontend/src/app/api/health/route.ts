import { NextResponse } from "next/server";

// In-Memory Store (wird bei Server-Neustart zurückgesetzt)
// Für Persistenz: später durch eine DB oder Datei ersetzen
const favoriteTeams = new Set<string>();

export async function GET(
  request: Request,
  { params }: { params: { teamId: string } }
) {
  return NextResponse.json({ isFavorite: favoriteTeams.has(params.teamId) });
}

export async function POST(
  request: Request,
  { params }: { params: { teamId: string } }
) {
  if (favoriteTeams.has(params.teamId)) {
    favoriteTeams.delete(params.teamId);
    return NextResponse.json({ isFavorite: false, message: "Entfernt" });
  } else {
    favoriteTeams.add(params.teamId);
    return NextResponse.json({ isFavorite: true, message: "Hinzugefügt" });
  }
}