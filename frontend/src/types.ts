export type Region = "Americas" | "EMEA" | "Pacific" | "China" | "International";
export interface DirectoryTeam { id: string; name: string; logo: string | null; region: Region; isPartner: boolean }
export interface MatchTeam { name: string; id: string | null; logo: string | null }
export interface DayMatch {
  id: string; team1: MatchTeam; team2: MatchTeam;
  score1: string | null; score2: string | null;
  status: "upcoming" | "live" | "completed";
  startsAt: string | null; event: string; series: string; region: Region;
}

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
  id?: string;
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
  logo1: string | null;
  logo2: string | null;
  score1?: string;
  score2?: string;
  time: string;
  eta: string;
  status: "upcoming" | "live" | "completed" | "unknown";
  date: string;
  event?: string;
  series?: string;
}

export function isPlayer(member: RosterMember): boolean {
  const role = member.role.toLowerCase().trim();

  if (role === "") return true;

  const staffKeywords = [
    "coach",
    "manager",
    "analyst",
    "director",
    "staff",
    "trainer",
    "performance",
    "assistant",
  ];
  if (staffKeywords.some((keyword) => role.includes(keyword))) return false;

  if (member.is_staff) return false;

  const looksLikeAName = role.includes(" ") && role.split(" ").length >= 2;
  if (looksLikeAName) return true;

  return true;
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
