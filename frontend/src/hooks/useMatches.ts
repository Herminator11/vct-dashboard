import { useQuery } from "@tanstack/react-query";
import type { MatchProps } from "../components/MatchCard";
import { getTeamLogoPath } from "../utils/teamLogo";
import { fetchJson } from "../utils/fetchJson";
import { formatApiRelative, formatDay } from "../utils/format";

export function useMatches(selectedEventId: string | null) {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["eventMatches", selectedEventId],
    enabled: !!selectedEventId,
    retry: 1,
    queryFn: async () => {
      const json = await fetchJson(`/api/events/${selectedEventId}/matches`);
      const raw = json?.data?.segments || json?.segments || json?.data || [];

      const matches: MatchProps[] = (Array.isArray(raw) ? raw : []).map((m: any, i: number) => {
        const t1Name = m.team1?.name || "TBD";
        const t2Name = m.team2?.name || "TBD";
        const status = m.status?.toLowerCase().includes("live") ? "live" : m.status?.toLowerCase().includes("completed") ? "completed" : "upcoming";
        return {
          id: m.match_id || String(i),
          team1: t1Name,
          team2: t2Name,
          logo1: getTeamLogoPath(t1Name),
          logo2: getTeamLogoPath(t2Name),
          score1: m.team1?.score !== undefined ? String(m.team1.score) : "-",
          score2: m.team2?.score !== undefined ? String(m.team2.score) : "-",
          // Beendete Matches haben keine Uhrzeit in der API
          time: m.time || formatApiRelative(m.eta || "") || "",
          eta: "",
          status,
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
