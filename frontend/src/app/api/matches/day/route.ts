import { NextResponse, type NextRequest } from "next/server";
import { inRange, parseUtcTimestamp, toDayMatch } from "@/lib/dayMatches";
import { buildTeamIndex, type TeamIndex } from "@/lib/teamIndex";
import { getDirectory, isDirectoryReady, prepareDirectory } from "@/lib/teamDirectory";
import { PYTHON_API_URL } from "@/lib/upstream";
import type { DayMatch } from "@/types";

const MAX_SPAN_MS = 48 * 60 * 60 * 1000;
const MAX_PAGES = 5;

type Source = "upcoming" | "results";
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

// upcoming ist aufsteigend, results absteigend nach Datum sortiert: Seite für Seite laden, bis eine
// Seite über den Bereich hinausreicht (upcoming: spätester Start >= to; results: frühester < from)
async function collect(source: Source, from: Date, to: Date, index: TeamIndex): Promise<DayMatch[]> {
  const matches: DayMatch[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const items = await fetchPage(source, page);
    if (items.length === 0) break;
    for (const item of items) {
      const match = toDayMatch(item, source, index);
      if (match && inRange(match, from, to)) matches.push(match);
    }
    const times = items
      .map((item) => parseUtcTimestamp((item as { unix_timestamp?: unknown } | null)?.unix_timestamp)?.getTime())
      .filter((time): time is number => time !== undefined);
    if (times.length === 0) continue;
    if (source === "upcoming" ? Math.max(...times) >= to.getTime() : Math.min(...times) < from.getTime()) break;
  }
  return matches;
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
    await prepareDirectory();
    const [teams, ready] = await Promise.all([getDirectory(), isDirectoryReady()]);
    index = buildTeamIndex(teams);
    directoryReady = ready;
  } catch {
    return NextResponse.json({ error: "Fehler beim Laden des Teamverzeichnisses" }, { status: 500 });
  }

  try {
    const [upcoming, results] = await Promise.all([
      collect("upcoming", from, to, index),
      collect("results", from, to, index),
    ]);
    // Ein Match kann kurz in beiden Listen stehen; das Ergebnis gewinnt
    const byId = new Map<string, DayMatch>();
    for (const match of [...upcoming, ...results]) byId.set(match.id, match);
    return NextResponse.json({ matches: [...byId.values()], directoryReady });
  } catch (error) {
    if (error instanceof UpstreamError) {
      console.error("[matches/day]", error.message);
      return NextResponse.json({ error: "Die Matches konnten nicht von vlr.gg geladen werden" }, { status: 502 });
    }
    return NextResponse.json({ error: "Fehler beim Laden der Matches" }, { status: 500 });
  }
}
