import type { Region } from "../types";

export const MIN_QUERY_LENGTH = 2;

export interface TeamsFilter {
  q?: string;
  region?: Region;
  partner?: boolean;
}

/** Query-String für GET /api/teams. Die API ignoriert Suchbegriffe unter 2 Zeichen, hier fallen sie ganz weg. */
export function buildTeamsQuery(filter: TeamsFilter, page: number): string {
  const params = new URLSearchParams();
  const q = filter.q?.trim() ?? "";
  if (q.length >= MIN_QUERY_LENGTH) params.set("q", q);
  if (filter.region) params.set("region", filter.region);
  if (filter.partner) params.set("partner", "1");
  params.set("page", String(page));
  return params.toString();
}
