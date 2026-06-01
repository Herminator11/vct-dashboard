import { useQuery } from "@tanstack/react-query";
import type { MatchProps } from "../components/MatchCard";
import { getTeamLogoPath } from "../utils/teamLogo";

export function useTeamDetails(selectedTeamId: string | null) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["team", selectedTeamId],

    queryFn: async () => {
      if (!selectedTeamId) throw new Error("Keine Team ID vorhanden");

      const [detailsRes, matchesRes] = await Promise.all([
        fetch(`http://localhost:3000/api/teams/${selectedTeamId}/details`),
        fetch(`http://localhost:3000/api/teams/${selectedTeamId}/matches`),
      ]);

      if (!detailsRes.ok || !matchesRes.ok) {
        throw new Error("Fehler beim Laden der Team-Daten vom Server");
      }

      const detailsJson = await detailsRes.json();
      const matchesJson = await matchesRes.json();
      let payload = detailsJson;

      if (detailsJson.data?.segments && detailsJson.data.segments.length > 0) {
        payload = detailsJson.data.segments[0];
      } else if (detailsJson.segments && detailsJson.segments.length > 0) {
        payload = detailsJson.segments[0];
      } else if (detailsJson.data) {
        payload = Array.isArray(detailsJson.data)
          ? detailsJson.data[0]
          : detailsJson.data;
      } else if (Array.isArray(detailsJson) && detailsJson.length > 0) {
        payload = detailsJson[0];
      }

      const infoObj = payload.info || payload;

      const info = {
        name: infoObj.name || infoObj.title || "Unbekanntes Team",
        logo: infoObj.logo || infoObj.img || "",
      };

      const roster = payload.roster || payload.players || [];

      console.log("GEFUNDENER PAYLOAD:", payload);

      const mData =
        matchesJson.data?.segments ||
        matchesJson.segments ||
        matchesJson.data ||
        [];
      const allMappedMatches: MatchProps[] = mData.map((m: any, i: number) => {
        const t1Name = m.team1?.name || m.team1 || "TBD";
        const t2Name = m.team2?.name || m.team2 || "TBD";

        let s1 = "-";
        let s2 = "-";
        let isCompleted = false;

        if (m.score && typeof m.score === "string" && m.score.includes(":")) {
          const scores = m.score.split(":");
          s1 = scores[0];
          s2 = scores[1];
          isCompleted = true;
        }

        return {
          id: m.match_id || String(i),
          team1: t1Name,
          team2: t2Name,
          logo1: getTeamLogoPath(t1Name),
          logo2: getTeamLogoPath(t2Name),
          score1: s1,
          score2: s2,
          time: m.time || m.duration || (isCompleted ? "Beendet" : "TBD"),
          eta: m.eta || "",
          status: isCompleted ? "completed" : "upcoming",
          date: m.date || m.event || "Match",
        };
      });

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
