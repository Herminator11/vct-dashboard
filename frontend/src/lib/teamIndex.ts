import { VCT_TEAMS } from "../constants/teams";
import { normalizeTeamName } from "../utils/findTeam";
import type { DirectoryTeam, Region } from "../types";

export type TeamIndex = Map<string, DirectoryTeam[]>;

const PARTNERS_BY_ID = new Map(VCT_TEAMS.map((team) => [team.id, team]));

// Aliasse und Tags gelten nur für den Partner mit dieser id
export const buildTeamIndex = (teams: DirectoryTeam[]): TeamIndex => {
  const index: TeamIndex = new Map();
  for (const team of teams) {
    const partner = PARTNERS_BY_ID.get(team.id);
    const names = [team.name, ...(partner ? [partner.name, partner.tag, ...(partner.aliases ?? [])] : [])];
    for (const key of new Set(names.map(normalizeTeamName))) {
      const list = index.get(key);
      if (list) list.push(team);
      else index.set(key, [team]);
    }
  }
  return index;
};

// Nur exakte Treffer; mehrdeutig -> null (lieber kein Link als ein falscher)
export const resolveTeam = (
  index: TeamIndex,
  name: string,
  region: Region | null,
): DirectoryTeam | null => {
  const candidates = index.get(normalizeTeamName(name)) ?? [];
  const filtered = region ? candidates.filter((team) => team.region === region) : candidates;
  return filtered.length === 1 ? filtered[0] : null;
};
