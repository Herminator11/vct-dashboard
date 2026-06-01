import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export function useFavoriteTeam(teamId: string | null) {
  // Wir holen uns den QueryClient, um den Cache steuern zu können
  const queryClient = useQueryClient();

  // 1. QUERY: Holt den aktuellen Status beim Laden der Seite
  const { data, isLoading } = useQuery({
    queryKey: ["favorite", teamId],
    queryFn: async () => {
      if (!teamId) return { isFavorite: false };
      const res = await fetch(`http://localhost:3000/api/teams/${teamId}/favorite`);
      return res.json();
    },
    enabled: !!teamId,
  });

  const toggleFavorite = useMutation({
    mutationFn: async () => {
      const res = await fetch(`http://localhost:3000/api/teams/${teamId}/favorite`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Fehler beim Speichern");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["favorite", teamId] });
    }
  });

  return {
    isFavorite: data?.isFavorite || false,
    isLoading,
    toggleFavorite
  };
}