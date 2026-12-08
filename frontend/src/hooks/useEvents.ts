import { useQuery } from "@tanstack/react-query";
import type { VctEvent } from "../lib/events";
import { fetchJson } from "../utils/fetchJson";

export type { VctEvent };

/** VCT-Events vom Scraper, laufende zuerst */
export function useEvents() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["events"],
    retry: 1,
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<VctEvent[]> => {
      const json = await fetchJson("/api/events");
      return Array.isArray(json?.events) ? json.events : [];
    },
  });
  return { events: data ?? [], isLoadingEvents: isLoading, isError, refetch };
}
