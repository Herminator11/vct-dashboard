// Roster Member
export interface RosterMember {
  id: string;
  url: string;
  alias: string;
  real_name: string;
  avatar: string;
  country: string;
  is_captain: boolean;
  role: string;
  is_staff: boolean;
}

export type Player = RosterMember;
export type Staff = RosterMember;

// Social Media
export interface SocialMedia {
  twitter?: string;
  twitch?: string;
  youtube?: string;
  instagram?: string;
}

// API Match Daten
export interface ApiMatch {
  match_id?: string;
  id?: string; // Manchmal heißt es in der API id, manchmal match_id
  url?: string;
  event?: string;
  event_name?: string;
  tournament_name?: string;
  round_info?: string;
  date?: string;
  time?: string;
  duration?: string;
  time_completed?: string;
  eta?: string;
  score?: string;
  score1?: string;
  score2?: string;
  team1?: string | { id: string; name: string };
  team2?: string | { id: string; name: string };

  status?: "completed" | "upcoming" | string;
}

export interface Team {
  id: string;
  name: string;
  tag: string;
  logo: string;
  country: string;
  region: string;
  socials: SocialMedia;
  earnings: string;
  roster: RosterMember[];
  upcoming: ApiMatch[];
  matches: ApiMatch[];
}

//API Response für Team Details
export interface TeamApiResponse {
  status: "success" | "error";
  data:
    | {
        status: number;
        segments: Team[];
      }
    | Team;
  meta: null | Record<string, unknown>;
  message: null | string;
}

// Frontend Components
export interface MatchProps {
  id: string;
  team1: string;
  team2: string;
  team1Id?: string;
  team2Id?: string;
  logo1: string;
  logo2: string;
  score1?: string;
  score2?: string;
  time: string;
  eta: string;
  status: "upcoming" | "live" | "completed" | "unknown";
  date: string;
}

// Type Guards
export function isPlayer(member: RosterMember): boolean {
  if (member.is_captain) return true;
  const role = member.role.toLowerCase().trim();
  return (
    role === "" ||
    role.includes("stand-in") ||
    role.includes("player") ||
    role.includes("captain") ||
    role.includes("igl")
  );
}

export function isStaff(member: RosterMember): boolean {
  return !isPlayer(member);
}

export function formatRole(role: string): string {
  if (!role) return "Player";
  return role
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}
