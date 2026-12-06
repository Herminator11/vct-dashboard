import { useInfiniteQuery } from "@tanstack/react-query";
import { buildTeamsQuery, type TeamsFilter } from "../lib/teamsQuery";
import type { DirectoryTeam } from "../types";
import { fetchJson } from "../utils/fetchJson";

interface TeamsPage {
  teams: DirectoryTeam[];
  total: number;
  page: number;
  directoryReady: boolean;
}

export function useTeams(filter: TeamsFilter) {
  const q = filter.q?.trim() ?? "";
  const query = useInfiniteQuery({
    queryKey: ["teams", q, filter.region ?? null, filter.partner ?? false],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }): Promise<TeamsPage> =>
      fetchJson(`/api/teams?${buildTeamsQuery({ ...filter, q }, pageParam)}`, signal),
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((sum, p) => sum + p.teams.length, 0);
      return last.teams.length > 0 && loaded < last.total ? last.page + 1 : undefined;
    },
    staleTime: 60_000,
  });
  const pages = query.data?.pages ?? [];
  return {
    teams: pages.flatMap((p) => p.teams),
    total: pages[0]?.total ?? 0,
    directoryReady: pages[0]?.directoryReady ?? true,
    fetchNextPage: query.fetchNextPage,
    hasNextPage: query.hasNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
    isLoading: query.isLoading,
    // Fehler beim Nachladen verdeckt keine bereits geladenen Seiten
    isError: query.isError && !query.data,
    isFetchNextPageError: query.isFetchNextPageError,
    refetch: query.refetch,
  };
}
