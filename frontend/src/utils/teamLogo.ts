import { VCT_TEAMS } from "../constants/teams";

const teamToAbbrMap: Record<string, string> = VCT_TEAMS.reduce((acc, team) => {
  acc[team.name.toLowerCase()] = team.tag.toLowerCase();
  acc[team.tag.toLowerCase()] = team.tag.toLowerCase(); 
  return acc;
}, {} as Record<string, string>);

const OVERRIDES: Record<string, string> = {
  "team envy": "nv",
  "envy": "nv",
  "krü esports": "kru",
  "kru esports": "kru",
  "krü": "kru",
  "kru": "kru",
  "cloud9": "c9",
  "c9": "c9",
  "loud": "loud",
  "loud esports": "loud"
};

export const getTeamLogoPath = (apiTeamName: string | undefined, apiLogoUrl?: string): string => {
  if (!apiTeamName || apiTeamName === "TBD") {
    return "/valorant.png";
  }
  
  const normalizedApiName = apiTeamName.toLowerCase().trim();
  
  let abbr = OVERRIDES[normalizedApiName];

  if (!abbr) {
    abbr = teamToAbbrMap[normalizedApiName];
  }

  if (!abbr) {
    const foundKey = Object.keys(teamToAbbrMap).find(key => {
      return normalizedApiName.includes(key) && key !== "loud"; 
    });
    
    if (foundKey) {
      abbr = teamToAbbrMap[foundKey];
    }
  }

  if (abbr) {
    const safeAbbr = abbr.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
    return `/logos/teams/${safeAbbr}.png`;
  }

  console.log(`🔍 [Logo-Check] Kein lokales Bild für: "${apiTeamName}". Die API lieferte als Logo-URL:`, apiLogoUrl);

  // API Fallback
  if (apiLogoUrl && apiLogoUrl.length > 5 && !apiLogoUrl.includes("vlr.png") && !apiLogoUrl.includes("sil.png")) {
    console.log(`[Logo-Check] Using API image for "${apiTeamName}"!`);
    return apiLogoUrl;
  }

  console.log(`[Logo-Check] Kein brauchbares API-Bild für "${apiTeamName}". Nutze rotes Valorant-V!`);
  return "/valorant.png";
};