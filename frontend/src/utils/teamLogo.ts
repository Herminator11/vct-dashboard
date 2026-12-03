import { findTeam, normalizeTeamName } from "./findTeam";

const isPlaceholder = (url: string) => url.length <= 5 || url.includes("vlr.png") || url.includes("sil.png");

/** Lokales Partnerlogo, sonst das Logo aus dem Verzeichnis, sonst null (dann zeigt TeamLogo Initialen). */
export const resolveLogo = (team: { name: string; logo: string | null } | null, rawName: string): string | null => {
  const partner = (team && findTeam(team.name)) ?? findTeam(rawName);
  if (partner) return `/logos/teams/${normalizeTeamName(partner.tag)}.png`;
  return team?.logo && !isPlaceholder(team.logo) ? team.logo : null;
};

/** Kürzel für die Ersatzkachel: Anfangsbuchstaben zweier Wörter oder die ersten zwei Zeichen. */
export const initials = (name: string): string => {
  const words = name.trim().split(/\s+/).filter(Boolean).map((w) => Array.from(w));
  if (words.length === 0) return "?";
  const chars = words.length > 1 ? [words[0][0], words[1][0]] : words[0].slice(0, 2);
  return chars.join("").toUpperCase();
};
