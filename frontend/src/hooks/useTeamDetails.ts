import { useEffect, useState } from "react";
import type { MatchProps } from "../components/MatchCard";
import { getTeamLogoPath } from "../utils/teamLogo";

export function useTeamDetails(selectedTeamId: string | null) {
  const [teamInfo, setTeamInfo] = useState<{name: string, logo: string} | null>(null);
  const [teamRoster, setTeamRoster] = useState<any[]>([]);
  const [teamMatches, setTeamMatches] = useState<MatchProps[]>([]);
  const [teamUpcoming, setTeamUpcoming] = useState<MatchProps[]>([]);
  const [isLoadingTeamDetail, setIsLoadingTeamDetail] = useState(false);

  useEffect(() => {
    if (!selectedTeamId) return;
    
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

        console.log("[useTeamDetails] fetched details:", detailsJson);
        console.log("[useTeamDetails] fetched matches:", matchesJson);

        if (!isActive) return;

        // find team segment in several possible shapes
        let teamData: any = null;
        if (detailsJson?.data?.segments && detailsJson.data.segments.length > 0) {
          teamData = detailsJson.data.segments[0];
        } else if (detailsJson?.segments && detailsJson.segments.length > 0) {
          teamData = detailsJson.segments[0];
        } else if (Array.isArray(detailsJson)) {
          // API sometimes returns an array whose first element contains the payload
          const first = detailsJson[0];
          if (first?.data?.segments && first.data.segments.length > 0) {
            teamData = first.data.segments[0];
          } else if (first?.segments && first.segments.length > 0) {
            teamData = first.segments[0];
          } else {
            teamData = first;
          }
        } else if (detailsJson?.data && !Array.isArray(detailsJson.data) && Object.keys(detailsJson.data).length > 0) {
          // sometimes API returns object with keys
          // if data contains segments use that
          if (detailsJson.data.segments && detailsJson.data.segments.length > 0) {
            teamData = detailsJson.data.segments[0];
          } else {
            teamData = detailsJson.data;
          }
        }

        console.log("[useTeamDetails] resolved teamData:", teamData);

        if (teamData) {
          const teamName = teamData.name || teamData.team_name || teamData.tag || "Unbekanntes Team";
          const roster = teamData.roster || teamData.players || teamData.members || [];
          const logoPath = getTeamLogoPath(teamName, teamData.logo);
          console.log("[useTeamDetails] resolved teamName, roster length, logoPath:", { teamName, rosterLength: Array.isArray(roster) ? roster.length : null, logoPath, rawLogoUrl: teamData.logo });
          setTeamInfo({ name: teamName, logo: logoPath });
          setTeamRoster(Array.isArray(roster) ? roster : []);
        } else {
          console.error("[useTeamDetails] Kein Team in der API-Antwort gefunden!", detailsJson);
          setTeamInfo({ name: "Unbekanntes Team", logo: "/valorant.png" });
          setTeamRoster([]);
        }

        const rawMatches = matchesJson?.data?.segments || matchesJson?.segments || matchesJson?.data || matchesJson || [];

        const allMappedMatches: MatchProps[] = (Array.isArray(rawMatches) ? rawMatches : []).map((m: any, i: number) => {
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
  }, [selectedTeamId]);

  return { teamInfo, teamRoster, teamMatches, teamUpcoming, isLoadingTeamDetail };
}
