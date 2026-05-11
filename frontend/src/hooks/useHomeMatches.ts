import { useState, useEffect } from "react";
import type { MatchProps } from "../components/MatchCard";
import { getTeamLogoPath } from "../utils/teamLogo";
import { VCT_TEAMS } from "../constants/teams";

export function useHomeMatches() {
  const [upcomingMatches, setUpcomingMatches] = useState<MatchProps[]>([]);
  const [completedMatches, setCompletedMatches] = useState<MatchProps[]>([]);
  const [isLoadingHome, setIsLoadingHome] = useState(false);

  useEffect(() => {
    let isActive = true;
    const fetchHomeData = async () => {
      setIsLoadingHome(true);
      try {
        const [upRes, resRes] = await Promise.all([
          fetch("http://localhost:3000/api/matches/upcoming"),
          fetch("http://localhost:3000/api/matches/results")
        ]);
        const upJson = await upRes.json();
        const resJson = await resRes.json();
        if (!isActive) return;

        const processMatches = (rawMatches: any[], status: "upcoming" | "completed") => {
          const mapped: MatchProps[] = (rawMatches || []).map((m: any, i: number) => {
            
            const t1Id = m.team1?.id || "";
            const t2Id = m.team2?.id || "";
            const t1Name = m.team1?.name || m.team1 || "TBD";
            const t2Name = m.team2?.name || m.team2 || "TBD";
            const rawTime = m.time || m.time_completed || m.eta || (status === "upcoming" ? "Demnächst" : "Beendet");
            const cleanTime = typeof rawTime === "string" 
              ? rawTime.replace(/(\d+h)\s+\d+m/, "$1") 
              : rawTime;

            return {
              id: m.match_id || m.id || String(i),
              team1: t1Name,
              team2: t2Name,
              team1Id: t1Id,
              team2Id: t2Id,
              logo1: getTeamLogoPath(t1Name),
              logo2: getTeamLogoPath(t2Name),

              score1: m.score1 !== undefined ? m.score1 : undefined,
              score2: m.score2 !== undefined ? m.score2 : undefined,

              time: cleanTime,
              eta: m.eta || "",
              status: status,
              date: m.date || m.round_info || m.tournament_name || m.event_name || "VCT"
            };
          });

          return mapped.filter(match => {
            const allowedVctIds = VCT_TEAMS.map(team => team.id);
            const isVctById = allowedVctIds.includes(match.team1Id!) || allowedVctIds.includes(match.team2Id!);
            
            if (isVctById) return true;

            const t1 = match.team1.toLowerCase().trim();
            const t2 = match.team2.toLowerCase().trim();

            const forbiddenWords = ["junior", "academy", " gc", "game changers", "female"]; 
            if (forbiddenWords.some(word => t1.includes(word) || t2.includes(word))) return false;

            return VCT_TEAMS.some(vctTeam => {
              const vName = vctTeam.name.toLowerCase();
              const vTag = vctTeam.tag.toLowerCase();
              return t1 === vName || t1 === vTag || t2 === vName || t2 === vTag;
            });
          });
        };

        setUpcomingMatches(processMatches(upJson.data?.segments || upJson.data || [], "upcoming").slice(0, 6));
        setCompletedMatches(processMatches(resJson.data?.segments || resJson.data || [], "completed").slice(0, 6));
      } catch (error) {
        if (isActive) console.error("Fehler beim Laden der Home-Matches:", error);
      } finally {
        if (isActive) setIsLoadingHome(false);
      }
    };
    fetchHomeData();
    return () => { isActive = false; };
  }, []);
  return { upcomingMatches, completedMatches, isLoadingHome };
}