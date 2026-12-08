import { NextResponse, type NextRequest } from "next/server";
import { enrichEventMatches, isRegion } from "@/lib/events";
import { loadTeamIndex } from "@/lib/loadTeamIndex";
import { PYTHON_API_URL, invalidId, isValidId } from "@/lib/upstream";

export async function GET(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  if (!isValidId(eventId)) return invalidId();
  // Region des Events (aus der Eventliste); ohne sie sucht die Zuordnung in allen Regionen
  const regionParam = request.nextUrl.searchParams.get("region");
  if (regionParam !== null && !isRegion(regionParam)) {
    return NextResponse.json({ error: "Ungültige Region" }, { status: 400 });
  }
  const region = isRegion(regionParam) ? regionParam : null;

  try {
    const [response, { index }] = await Promise.all([
      fetch(`${PYTHON_API_URL}/v2/events/matches?event_id=${eventId}`, { cache: "no-store" }),
      loadTeamIndex(),
    ]);
    if (!response.ok) return NextResponse.json({ error: "Die Event-Matches konnten nicht geladen werden" }, { status: 502 });
    const segments = (await response.json().catch(() => null))?.data?.segments;
    if (!Array.isArray(segments)) return NextResponse.json({ error: "Unerwartetes Format" }, { status: 502 });
    return NextResponse.json({ segments: enrichEventMatches(segments, index, region) });
  } catch {
    return NextResponse.json({ error: "Fehler beim Laden der Event-Matches" }, { status: 500 });
  }
}
