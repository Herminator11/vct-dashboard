import { inRange, parseUtcTimestamp, toDayMatch } from "./dayMatches";
import type { TeamIndex } from "./teamIndex";
import type { DayMatch } from "../types";

export const MAX_PAGES = 5;

export type Source = "upcoming" | "results";
export type FetchPage = (source: Source, page: number) => Promise<unknown[]>;

// upcoming ist aufsteigend, results absteigend nach Datum sortiert: Seite für Seite laden, bis eine
// Seite über den Bereich hinausreicht (upcoming: spätester Start >= to; results: frühester < from).
// truncated: Seitenlimit oder fehlende Zeitstempel beendeten die Schleife, bevor der Tagesrand erreicht war.
export async function collectMatches(
  source: Source,
  from: Date,
  to: Date,
  index: TeamIndex,
  fetchPage: FetchPage,
): Promise<{ matches: DayMatch[]; truncated: boolean }> {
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
    // Ohne Zeitstempel lässt sich der Rand nicht bestimmen; weitere Seiten würden nur Zeit kosten
    if (times.length === 0) {
      console.warn(`[collectMatches] ${source}, Seite ${page}: keine Zeitstempel, Laden abgebrochen`);
      return { matches, truncated: true };
    }
    if (source === "upcoming" ? Math.max(...times) >= to.getTime() : Math.min(...times) < from.getTime()) break;
    if (page === MAX_PAGES) return { matches, truncated: true };
  }
  return { matches, truncated: false };
}
