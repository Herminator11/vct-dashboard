import { useQuery } from "@tanstack/react-query";
import type { MatchProps } from "../components/MatchCard";
import { getTeamLogoPath } from "../utils/teamLogo";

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
  const { data, isLoading, isError } = useQuery({
    queryKey: ["team", selectedTeamId],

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
      console.log("Team Details vom Server:", detailsJson);
      console.log("Matches vom Server:", matchesJson);
      const segments = detailsJson.data?.segments || [];
      const teamData = segments.length > 0 ? segments[0] : {};

      const info = {
        name: teamData.name || "Unbekanntes Team",
        logo: teamData.logo || undefined,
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

          let relativeTime = m.date || "Unbekannt";
          if (parsedDate && !isNaN(parsedDate.getTime())) {
            const diffMs = Date.now() - parsedDate.getTime();
            const diffMinutes = Math.floor(Math.abs(diffMs) / 1000 / 60);
            const diffHours = Math.floor(diffMinutes / 60);
            const diffDays = Math.floor(diffHours / 24);

            if (diffMinutes < 1) {
              relativeTime = "Gerade eben";
            } else {
              const amount =
                diffDays >= 1
                  ? `${diffDays}d`
                  : diffHours >= 1
                    ? `${diffHours}h`
                    : `${diffMinutes}m`;
              // Negative Differenz = Match liegt in der Zukunft
              relativeTime = diffMs < 0 ? `in ${amount}` : `${amount} ago`;
            }
          }

          return {
            id: m.match_id || String(i),
            team1: t1Name,
            team2: t2Name,
            logo1: getTeamLogoPath(t1Name),
            logo2: getTeamLogoPath(t2Name),
            score1: isCompleted ? scores[0].trim() : "-",
            score2: isCompleted ? scores[1].trim() : "-",
            time: relativeTime,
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
  };
}
