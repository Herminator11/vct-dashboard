import { useQuery } from "@tanstack/react-query";
import { fetchJson } from "../utils/fetchJson";

export function usePlayerDetails(playerId: string | null) {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["player", playerId],
    enabled: !!playerId,
    retry: 1,
    queryFn: async () => {
      const json = await fetchJson(`/api/players/${playerId}`);
      const player = json?.data?.segments?.[0];
      if (!player) throw new Error("Spieler nicht gefunden");
      return player;
    },
  });

  return { player: data, isLoadingPlayer: isLoading, isError, refetch };
}
