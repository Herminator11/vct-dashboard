import { findTeam, normalizeTeamName } from "./findTeam";

export const getTeamLogoPath = (apiTeamName: string | undefined, apiLogoUrl?: string): string => {
  if (!apiTeamName || apiTeamName === "TBD") {
    return "/valorant.png";
  }

  const team = findTeam(apiTeamName);
  if (team) {
    return `/logos/teams/${normalizeTeamName(team.tag)}.png`;
  }

  // API Fallback
  if (apiLogoUrl && apiLogoUrl.length > 5 && !apiLogoUrl.includes("vlr.png") && !apiLogoUrl.includes("sil.png")) {
    return apiLogoUrl;
  }

  return "/valorant.png";
};
