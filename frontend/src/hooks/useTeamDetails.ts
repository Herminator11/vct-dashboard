import { useEffect, useState } from "react";
import type { MatchProps } from "../components/MatchCard";
import { getTeamLogoPath } from "../utils/teamLogo";

export function useTeamDetails(selectedTeamId: string | null, currentView: string) {
  const [teamInfo, setTeamInfo] = useState<{name: string, logo: string} | null>(null);
  const [teamRoster, setTeamRoster] = useState<any[]>([]);
  const [teamMatches, setTeamMatches] = useState<MatchProps[]>([]);
  const [teamUpcoming, setTeamUpcoming] = useState<MatchProps[]>([]);
  const [isLoadingTeamDetail, setIsLoadingTeamDetail] = useState(false);

  useEffect(() => {
    if (currentView !== "team-detail" || !selectedTeamId) return;
    
    let isActive = true;
    const fetchTeamDetails = async () => {
      setIsLoadingTeamDetail(true);
      setTeamRoster([]);
      setTeamMatches([]);
      setTeamUpcoming([]);
      
      try {
        const [detailsRes, matchesRes] = await Promise.all([
          fetch(`http://localhost:3000/api/teams/${selectedTeamId}/details`),
          fetch(`http://localhost:3000/api/teams/${selectedTeamId}/matches`)
        ]);
        
        const detailsJson = await detailsRes.json();
        const matchesJson = await matchesRes.json();
        
        if (!isActive) return;

        const teamData = detailsJson.data?.segments?.[0] || {};
        const teamName = teamData.name || "Unbekanntes Team";
        setTeamInfo({ name: teamName, logo: getTeamLogoPath(teamName) });
        
        setTeamRoster(teamData.roster || []);

        const rawMatches = matchesJson.data?.segments || matchesJson.data || [];
        
        const allMappedMatches: MatchProps[] = rawMatches.map((m: any, i: number) => {
          const t1Name = m.team1?.name || m.team1 || "TBD";
          const t2Name = m.team2?.name || m.team2 || "TBD";
          
          let s1 = "-"; 
          let s2 = "-";
          let isCompleted = false;

          if (m.score && typeof m.score === 'string' && m.score.includes(":")) {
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
            date: m.date || m.event || "Match" 
          };
        });
        
        const upcoming = allMappedMatches.filter(m => m.status === "upcoming");
        const completed = allMappedMatches.filter(m => m.status === "completed");

        setTeamUpcoming(upcoming);
        setTeamMatches(completed);

      } catch (error) {
        if (isActive) console.error("Fehler bei Team-Details:", error);
      } finally {
        if (isActive) setIsLoadingTeamDetail(false);
      }
    };

    fetchTeamDetails();
    return () => { isActive = false; };
  }, [selectedTeamId, currentView]);

  return { teamInfo, teamRoster, teamMatches, teamUpcoming, isLoadingTeamDetail };
}