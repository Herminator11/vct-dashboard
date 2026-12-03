import { VCT_TEAMS, type VctTeam } from "../constants/teams";

// Ignoriert Groß-/Kleinschreibung und Akzente ("KRÜ" = "kru")
export const normalizeTeamName = (value: string): string =>
  value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

const index = new Map<string, VctTeam>(
  VCT_TEAMS.flatMap((team) =>
    [team.name, team.tag, ...(team.aliases ?? [])].map(
      (key) => [normalizeTeamName(key), team] as const,
    ),
  ),
);

// Nur exakte Treffer: Teilstrings ordneten fremde Teams falsch zu
export const findTeam = (name: string): VctTeam | undefined => index.get(normalizeTeamName(name));
