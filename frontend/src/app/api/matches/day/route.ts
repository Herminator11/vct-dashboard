import { NextResponse, type NextRequest } from "next/server";
import { collectMatches, type Source } from "@/lib/collectMatches";
import { loadTeamIndex } from "@/lib/loadTeamIndex";
import type { TeamIndex } from "@/lib/teamIndex";
import { PYTHON_API_URL } from "@/lib/upstream";
import type { DayMatch } from "@/types";

const MAX_SPAN_MS = 48 * 60 * 60 * 1000;

const QUERY: Record<Source, string> = { upcoming: "upcoming_extended", results: "results" };

class UpstreamError extends Error {}

async function fetchPage(source: Source, page: number): Promise<unknown[]> {
  let response: Response;
  try {
    response = await fetch(`${PYTHON_API_URL}/v2/match?q=${QUERY[source]}&from_page=${page}&to_page=${page}`, {
      cache: "no-store",
    });
  } catch {
    throw new UpstreamError(`${source} Seite ${page}: nicht erreichbar`);
  }
  if (!response.ok) throw new UpstreamError(`${source} Seite ${page}: HTTP ${response.status}`);
  const segments = (await response.json().catch(() => null))?.data?.segments;
  if (!Array.isArray(segments)) throw new UpstreamError(`${source} Seite ${page}: unerwartetes Format`);
  return segments;
}

const parseDate = (value: string | null): Date | null => {
  if (!value) return null;
  const date = new Date(value);
  return isNaN(date.getTime()) ? null : date;
};

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const from = parseDate(params.get("from"));
  const to = parseDate(params.get("to"));
  if (!from || !to || to <= from || to.getTime() - from.getTime() > MAX_SPAN_MS) {
    return NextResponse.json({ error: "Ungültiger Zeitraum" }, { status: 400 });
  }

  let index: TeamIndex;
  let directoryReady: boolean;
  try {
    ({ index, directoryReady } = await loadTeamIndex());
  } catch {
    return NextResponse.json({ error: "Fehler beim Laden des Teamverzeichnisses" }, { status: 500 });
  }

  try {
    const [upcoming, results] = await Promise.all([
      collectMatches("upcoming", from, to, index, fetchPage),
      collectMatches("results", from, to, index, fetchPage),
    ]);
    // Ein Match kann kurz in beiden Listen stehen; das Ergebnis gewinnt
    const byId = new Map<string, DayMatch>();
    for (const match of [...upcoming.matches, ...results.matches]) byId.set(match.id, match);
    return NextResponse.json({
      matches: [...byId.values()],
      directoryReady,
      truncated: upcoming.truncated || results.truncated,
    });
  } catch (error) {
    if (error instanceof UpstreamError) {
      console.error("[matches/day]", error.message);
      return NextResponse.json({ error: "Die Matches konnten nicht von vlr.gg geladen werden" }, { status: 502 });
    }
    return NextResponse.json({ error: "Fehler beim Laden der Matches" }, { status: 500 });
  }
}
