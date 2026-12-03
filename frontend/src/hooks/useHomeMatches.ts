import { useQuery } from "@tanstack/react-query";
import type { MatchProps } from "../types";
import { getTeamLogoPath } from "../utils/teamLogo";
import { VCT_TEAMS } from "../constants/teams";
import { fetchJson } from "../utils/fetchJson";
import { formatApiRelative, formatUtcTimestamp } from "../utils/format";

function homeTime(m: any, status: "upcoming" | "completed"): string {
  if (status === "completed") return formatApiRelative(m.time_completed || m.time || "") ?? "";
  const relative = formatApiRelative(m.time_until_match || m.eta || "");
  const absolute = m.unix_timestamp ? formatUtcTimestamp(m.unix_timestamp) : null;
  return [relative, absolute].filter(Boolean).join(" · ");
}

const processMatches = (rawMatches: any[], status: "upcoming" | "completed") => {
  const mapped: MatchProps[] = (rawMatches || []).map((m: any, i: number) => {
    const t1Id = m.team1?.id || "";
    const t2Id = m.team2?.id || "";
    const t1Name = m.team1?.name || m.team1 || "TBD";
    const t2Name = m.team2?.name || m.team2 || "TBD";
    const isLive = status === "upcoming" && /^live$/i.test(m.time_until_match || "");

    return {
      id: m.match_id || m.match_page || m.id || String(i),
      team1: t1Name,
      team2: t2Name,
      team1Id: t1Id,
      team2Id: t2Id,
      logo1: getTeamLogoPath(t1Name),
      logo2: getTeamLogoPath(t2Name),
      score1: m.score1 !== undefined ? m.score1 : undefined,
      score2: m.score2 !== undefined ? m.score2 : undefined,
      time: isLive ? "" : homeTime(m, status),
      eta: "",
      status: isLive ? "live" : status,
      date: m.date || m.round_info || m.tournament_name || m.event_name || "VCT",
    };
  });

  return mapped.filter((match) => {
    const allowedVctIds = VCT_TEAMS.map((team) => team.id);
    if (allowedVctIds.includes(match.team1Id!) || allowedVctIds.includes(match.team2Id!)) return true;

    const t1 = match.team1.toLowerCase().trim();
    const t2 = match.team2.toLowerCase().trim();
    const forbiddenWords = ["junior", "academy", " gc", "game changers", "female"];
    if (forbiddenWords.some((word) => t1.includes(word) || t2.includes(word))) return false;

    return VCT_TEAMS.some((vctTeam) => {
      const vName = vctTeam.name.toLowerCase();
      const vTag = vctTeam.tag.toLowerCase();
      return t1 === vName || t1 === vTag || t2 === vName || t2 === vTag;
    });
  });
};

export function useHomeMatches() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["homeMatches"],
    retry: 1,
    queryFn: async () => {
      const [upJson, resJson] = await Promise.all([
        fetchJson("/api/matches/upcoming"),
        fetchJson("/api/matches/results"),
      ]);
      return {
        upcoming: processMatches(upJson.data?.segments || upJson.data || [], "upcoming").slice(0, 6),
        completed: processMatches(resJson.data?.segments || resJson.data || [], "completed").slice(0, 6),
      };
    },
  });

  return {
    upcomingMatches: data?.upcoming || [],
    completedMatches: data?.completed || [],
    isLoadingHome: isLoading,
    isError,
    refetch,
  };
}
