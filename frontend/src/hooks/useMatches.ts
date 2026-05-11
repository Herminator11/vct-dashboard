import { useEffect, useState } from "react";
import type { MatchProps } from "../components/MatchCard";
import { getTeamLogoPath } from "../utils/teamLogo";

export function useMatches(selectedEventId: string | null) {
  const [eventMatchesByDate, setEventMatchesByDate] = useState<Record<string, MatchProps[]>>({});
  const [isLoadingMatches, setIsLoadingMatches] = useState(false);

  useEffect(() => {
    if (!selectedEventId) return;
    let isActive = true;
    const fetchMatches = async () => {
      setIsLoadingMatches(true);
      setEventMatchesByDate({}); 
      try {
        const response = await fetch(`http://localhost:3000/api/events/${selectedEventId}/matches`);
        const json = await response.json();
        console.log("[useMatches] fetched:", json);
        if (!isActive) return;

        const raw = json?.data?.segments || json?.segments || json?.data || [];

        const mappedMatches: MatchProps[] = (Array.isArray(raw) ? raw : []).map((m: any, i: number) => {
          const t1Name = m.team1?.name || "TBD";
          const t2Name = m.team2?.name || "TBD";
          return {
            id: m.match_id || String(i),
            team1: t1Name, team2: t2Name,
            logo1: getTeamLogoPath(t1Name), logo2: getTeamLogoPath(t2Name),
            score1: m.team1?.score !== undefined ? String(m.team1.score) : "-",
            score2: m.team2?.score !== undefined ? String(m.team2.score) : "-",
            time: m.time || (m.status === "Upcoming" ? "Demnächst" : "TBD"),
            eta: m.eta || "",
            status: m.status?.toLowerCase().includes("live") ? "live" : m.status?.toLowerCase().includes("completed") ? "completed" : "upcoming",
            date: m.date || "Demnächst" 
          };
        });

        const grouped = mappedMatches.reduce((acc, match) => {
          const dateKey = match.date; 
          if (!acc[dateKey]) acc[dateKey] = [];
          acc[dateKey].push(match);
          return acc;
        }, {} as Record<string, MatchProps[]>);

        setEventMatchesByDate(grouped);
      } catch (error) {
        if (isActive) console.error("Fehler beim Laden der Matches:", error);
      } finally {
        if (isActive) setIsLoadingMatches(false);
      }
    };
    fetchMatches();
    return () => { isActive = false; };
  }, [selectedEventId]);

  return { eventMatchesByDate, isLoadingMatches };
}
