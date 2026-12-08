import { useQuery } from "@tanstack/react-query";
import type { MatchProps } from "../components/MatchCard";
import { resolveLogo } from "../utils/teamLogo";
import { normalizeLogo } from "../lib/vct";
import { formatRelative } from "../utils/format";

interface VlrTeamObj {
  name?: string;
  tag?: string;
  logo?: string;
}

interface VlrApiMatch {
  match_id?: string;
  teams?: { name: string }[];
  team1?: string | VlrTeamObj;
  team2?: string | VlrTeamObj;
  score?: string;
  score1?: string;
  score2?: string;
  status?: string;
  time?: string;
  date?: string;
  eta?: string;
  event?: string;
  result?: string;
}

export function useTeamDetails(selectedTeamId: string | null) {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["team", selectedTeamId],
    retry: 1,

    queryFn: async () => {
      if (!selectedTeamId) throw new Error("Keine Team ID vorhanden");
      const [detailsRes, matchesRes] = await Promise.all([
        fetch(`/api/teams/${selectedTeamId}/details`),
        fetch(`/api/teams/${selectedTeamId}/matches`),
      ]);

      if (!detailsRes.ok || !matchesRes.ok) {
        throw new Error("Fehler beim Laden der Team-Daten vom Server");
      }

      const detailsJson = await detailsRes.json();
      const matchesJson = await matchesRes.json();
      if (detailsJson.error || matchesJson.error || !detailsJson.data?.segments?.length) {
        throw new Error("Fehlerantwort der API");
      }
      const segments = detailsJson.data?.segments || [];
      const teamData = segments.length > 0 ? segments[0] : {};

      const info = {
        name: teamData.name || "Unbekanntes Team",
        logo: resolveLogo({ name: teamData.name || "", logo: normalizeLogo(teamData.logo) }, teamData.name || "") || undefined,
      };

      const roster = teamData.roster || [];
      const mData = matchesJson.data?.segments || [];

      const allMappedMatches: MatchProps[] = mData.map(
        (m: VlrApiMatch, i: number) => {
          const t1Name =
            (typeof m.team1 === "object" ? m.team1?.name : m.team1) || "TBD";
          const t2Name =
            (typeof m.team2 === "object" ? m.team2?.name : m.team2) || "TBD";

          const score = m.score || "";
          const scores = score.split(":");
          const isCompleted =
            scores.length === 2 &&
            scores[0].trim() !== "" &&
            scores[1].trim() !== "";

          // Rohformat: "2026/06/012:00 am"
          const rawDate = (m.date || "").replace(
            /(\d{4}\/\d{2}\/\d{2})(\d)/,
            "$1 $2",
          );
          const parsedDate = rawDate ? new Date(rawDate) : null;

          const time =
            parsedDate && !isNaN(parsedDate.getTime())
              ? formatRelative(parsedDate.getTime() - Date.now())
              : m.date || "";

          return {
            id: m.match_id || String(i),
            team1: t1Name,
            team2: t2Name,
            logo1: resolveLogo(
              typeof m.team1 === "object" && m.team1 ? { name: t1Name, logo: normalizeLogo(m.team1.logo) } : null,
              t1Name,
            ),
            logo2: resolveLogo(
              typeof m.team2 === "object" && m.team2 ? { name: t2Name, logo: normalizeLogo(m.team2.logo) } : null,
              t2Name,
            ),
            score1: isCompleted ? scores[0].trim() : "-",
            score2: isCompleted ? scores[1].trim() : "-",
            time,
            eta: "",
            status: m.result || isCompleted ? "completed" : "upcoming",
            date: m.event || "VCT",
          };
        },
      );

      const upcoming = allMappedMatches.filter((m) => m.status === "upcoming");
      const completed = allMappedMatches.filter(
        (m) => m.status === "completed",
      );

      return { info, roster, completed, upcoming };
    },
    enabled: !!selectedTeamId,
  });

  return {
    teamInfo: data?.info || null,
    teamRoster: data?.roster || [],
    teamMatches: data?.completed || [],
    teamUpcoming: data?.upcoming || [],
    isLoadingTeamDetail: isLoading,
    isError: isError,
    refetch,
  };
}
