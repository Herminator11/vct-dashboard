import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  compareMatches,
  dayRange,
  groupByRegion,
  localDateKey,
  msUntilNextLocalMidnight,
  type Day,
} from "../lib/dayMatches";
import type { DayMatch, MatchProps } from "../types";
import { fetchJson } from "../utils/fetchJson";
import { formatUtcTimestamp } from "../utils/format";

export type { Day };

/**
 * Lokales Datum, das sich um Mitternacht ändert. Ohne das bliebe "Heute" nach Mitternacht auf dem
 * Vortag stehen: der Refetch nutzt Key und queryFn der letzten Darstellung.
 */
function useLocalDateKey(): string {
  const [dateKey, setDateKey] = useState(() => localDateKey(new Date()));
  useEffect(() => {
    const update = () => setDateKey(localDateKey(new Date()));
    // +1 s Puffer; nach Ruhezustand oder gedrosseltem Hintergrund-Tab hilft die Sichtbarkeitsprüfung
    const timer = setTimeout(update, msUntilNextLocalMidnight(new Date()) + 1000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [dateKey]);
  return dateKey;
}

/** Adapter für MatchCard */
export function toMatchProps(m: DayMatch): MatchProps {
  return {
    id: m.id,
    team1: m.team1.name,
    team2: m.team2.name,
    team1Id: m.team1.id ?? undefined,
    team2Id: m.team2.id ?? undefined,
    logo1: m.team1.logo,
    logo2: m.team2.logo,
    score1: m.score1 ?? undefined,
    score2: m.score2 ?? undefined,
    time: m.startsAt ? formatUtcTimestamp(m.startsAt) ?? "" : "",
    eta: "",
    status: m.status,
    date: "",
    event: m.event,
    series: m.series,
  };
}

/** Alle VCT-Matches eines lokalen Tages; favoriteIds (Task 8) füllt "Deine Teams" */
export function useDayMatches(day: Day, favoriteIds?: Set<string>) {
  const dateKey = useLocalDateKey();
  const [year, month, date] = dateKey.split("-").map(Number);
  // Mittag als Bezug, damit keine Zeitumstellung den Tag verschiebt
  const { from, to } = dayRange(day, new Date(year, month - 1, date, 12));
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["dayMatches", dateKey, day],
    retry: 1,
    refetchInterval: 60_000,
    queryFn: ({ signal }) =>
      fetchJson(
        `/api/matches/day?from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`,
        signal,
      ) as Promise<{ matches: DayMatch[]; directoryReady: boolean; truncated?: boolean }>,
  });

  const matches = data?.matches ?? [];
  const favorites =
    favoriteIds && favoriteIds.size > 0
      ? matches
          .filter((m) => (m.team1.id && favoriteIds.has(m.team1.id)) || (m.team2.id && favoriteIds.has(m.team2.id)))
          .sort(compareMatches)
      : [];

  return {
    groups: groupByRegion(matches),
    favorites,
    isLoading,
    // Ein fehlgeschlagener Refetch verdeckt keine bereits geladenen Daten
    isError: isError && !data,
    refetch,
    // Ohne Antwort nichts behaupten: der Hinweis erscheint erst, wenn die API "nicht bereit" meldet
    directoryReady: data?.directoryReady ?? true,
    truncated: data?.truncated ?? false,
  };
}
