import { VCT_TEAMS } from "../constants/teams";

const normalizeName = (name: string) =>
  name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();

const teamToAbbrMap: Record<string, string> = VCT_TEAMS.reduce((acc, team) => {
  acc[normalizeName(team.name)] = normalizeName(team.tag);
  return acc;
}, {} as Record<string, string>);

export const getTeamLogoPath = (
  apiTeamName: string | undefined,
  apiLogoUrl?: string
): string => {
  console.log(`🔍 [Logo-Check] Team: "${apiTeamName}" API URL:`, apiLogoUrl);

  if (apiLogoUrl && apiLogoUrl.startsWith("http")) {
    return apiLogoUrl;
  }

  if (!apiTeamName || apiTeamName === "TBD") {
    return "/valorant.png";
  }

  const normalizedApiName = normalizeName(apiTeamName);

  const foundKey = Object.keys(teamToAbbrMap).find(
    key =>
      normalizedApiName.includes(key) ||
      key.includes(normalizedApiName)
  );

  const abbr = foundKey ? teamToAbbrMap[foundKey] : null;

  if (abbr) {
    return `/logos/teams/${abbr}.png`;
  }

  return "/valorant.png";
};