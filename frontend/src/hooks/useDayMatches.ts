import { useQuery } from "@tanstack/react-query";
import { compareMatches, groupByRegion } from "../lib/dayMatches";
import type { DayMatch, MatchProps } from "../types";
import { fetchJson } from "../utils/fetchJson";
import { formatUtcTimestamp } from "../utils/format";

export type Day = "yesterday" | "today" | "tomorrow";
const OFFSET: Record<Day, number> = { yesterday: -1, today: 0, tomorrow: 1 };

/** Beginn des gewählten lokalen Kalendertags und Beginn des Folgetags (Browser-Zeitzone, DST-fest) */
export function dayRange(day: Day, now = new Date()): { from: Date; to: Date } {
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() + OFFSET[day]);
  const to = new Date(now.getFullYear(), now.getMonth(), now.getDate() + OFFSET[day] + 1);
  return { from, to };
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
  const { from, to } = dayRange(day);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["dayMatches", from.toISOString(), to.toISOString()],
    retry: 1,
    refetchInterval: 60_000,
    queryFn: ({ signal }) =>
      fetchJson(
        `/api/matches/day?from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`,
        signal,
      ) as Promise<{ matches: DayMatch[]; directoryReady: boolean }>,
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
    isError,
    refetch,
    // Ohne Antwort nichts behaupten: der Hinweis erscheint erst, wenn die API "nicht bereit" meldet
    directoryReady: data?.directoryReady ?? true,
  };
}
