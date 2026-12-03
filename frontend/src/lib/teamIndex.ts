import { VCT_TEAMS } from "../constants/teams";
import { normalizeTeamName } from "../utils/findTeam";
import type { DirectoryTeam, Region } from "../types";

// Namen/Aliasse gelten überall, Partner-Tags nur innerhalb einer konkreten Region
export interface TeamIndex {
  names: Map<string, DirectoryTeam[]>;
  tags: Map<string, DirectoryTeam[]>;
}

const PARTNERS_BY_ID = new Map(VCT_TEAMS.map((team) => [team.id, team]));

const add = (map: Map<string, DirectoryTeam[]>, keys: string[], team: DirectoryTeam) => {
  for (const key of new Set(keys.map(normalizeTeamName))) {
    const list = map.get(key);
    if (list) list.push(team);
    else map.set(key, [team]);
  }
};

// Aliasse und Tags gelten nur für den Partner mit dieser id
export const buildTeamIndex = (teams: DirectoryTeam[]): TeamIndex => {
  const index: TeamIndex = { names: new Map(), tags: new Map() };
  for (const team of teams) {
    const partner = PARTNERS_BY_ID.get(team.id);
    add(index.names, [team.name, ...(partner ? [partner.name, ...(partner.aliases ?? [])] : [])], team);
    if (partner) add(index.tags, [partner.tag], team);
  }
  return index;
};

// Nur exakte Treffer; mehrdeutig -> null (lieber kein Link als ein falscher)
export const resolveTeam = (
  index: TeamIndex,
  name: string,
  region: Region | null,
): DirectoryTeam | null => {
  const key = normalizeTeamName(name);
  const regional = region !== null && region !== "International";
  const candidates = new Set(index.names.get(key) ?? []);
  if (regional) for (const team of index.tags.get(key) ?? []) candidates.add(team);
  const filtered = [...candidates].filter((team) => !regional || team.region === region);
  return filtered.length === 1 ? filtered[0] : null;
};
