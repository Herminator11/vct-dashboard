import { useQuery } from "@tanstack/react-query";
import type { MatchProps } from "../components/MatchCard";
import type { Region } from "../types";
import { fetchJson } from "../utils/fetchJson";
import { formatApiRelative, formatDay } from "../utils/format";

interface RawTeam { name?: string; score?: string | number; id?: string | null; logo?: string | null }
interface RawMatch {
  match_id?: string;
  status?: string;
  date?: string;
  time?: string;
  eta?: string;
  event_series?: string;
  team1?: RawTeam;
  team2?: RawTeam;
}

export function useMatches(selectedEventId: string | null, region: Region | null) {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["eventMatches", selectedEventId, region],
    enabled: !!selectedEventId,
    retry: 1,
    queryFn: async () => {
      const json = await fetchJson(`/api/events/${selectedEventId}/matches${region ? `?region=${region}` : ""}`);
      const raw = json?.segments;

      const matches: MatchProps[] = (Array.isArray(raw) ? (raw as RawMatch[]) : []).map((m, i) => {
        const t1Name = m.team1?.name || "TBD";
        const t2Name = m.team2?.name || "TBD";
        const status = m.status?.toLowerCase().includes("live") ? "live" : m.status?.toLowerCase().includes("completed") ? "completed" : "upcoming";
        return {
          id: m.match_id || String(i),
          team1: t1Name,
          team2: t2Name,
          team1Id: m.team1?.id ?? undefined,
          team2Id: m.team2?.id ?? undefined,
          logo1: m.team1?.logo ?? null,
          logo2: m.team2?.logo ?? null,
          score1: m.team1?.score !== undefined ? String(m.team1.score) : "-",
          score2: m.team2?.score !== undefined ? String(m.team2.score) : "-",
          // Beendete Matches haben keine Uhrzeit in der API
          time: m.time || formatApiRelative(m.eta || "") || "",
          eta: "",
          status,
          series: m.event_series || undefined,
          date: m.date ? formatDay(m.date) : "Termin offen",
        };
      });

      return matches.reduce((acc, match) => {
        (acc[match.date] ||= []).push(match);
        return acc;
      }, {} as Record<string, MatchProps[]>);
    },
  });

  return { eventMatchesByDate: data || {}, isLoadingMatches: isLoading, isError, refetch };
}
