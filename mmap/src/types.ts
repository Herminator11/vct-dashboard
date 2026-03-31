export type MatchStatus = "UPCOMING" | "LIVE" | "COMPLETED";

// Typ für ein einzelnes Match
export interface Match {
  id: string;
  teamA: string;
  teamB: string;
  scoreA: number | null;
  scoreB: number | null;
  tournamentName: string;
  status: MatchStatus;
  startTime?: string;
}

// Typ für ein Team
export interface Team {
  id: string;
  name: string;
  logoUrl: string;
  region: "EMEA" | "Americas" | "Pacific" | "China";
}