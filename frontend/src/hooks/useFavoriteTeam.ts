import { useState, useEffect } from "react";

export function useFavoriteTeam(teamId: string | null) {
  const [isFavorite, setIsFavorite] = useState(false);
  const [isPending, setIsPending] = useState(false);

  const getAuthHeaders = (): Record<string, string> => {
    const token = localStorage.getItem("authToken");
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
    return headers;
  };

  // Beim Laden: aktuellen Favorit-Status vom Server holen
  useEffect(() => {
    if (!teamId) return;
    fetch(`/api/teams/${teamId}/favorite`, {
      headers: getAuthHeaders(),
    })
      .then((res) => res.json())
      .then((data) => setIsFavorite(data.isFavorite ?? false))
      .catch(() => setIsFavorite(false));
  }, [teamId]);

  // Favorit toggeln
  const mutate = async () => {
    if (!teamId) return;
    const token = localStorage.getItem("authToken");
    if (!token) {
      alert("Bitte zuerst einloggen!");
      return;
    }
    setIsPending(true);
    try {
      const res = await fetch(`/api/teams/${teamId}/favorite`, {
        method: "POST",
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (res.status === 401) {
        alert("Bitte zuerst einloggen!");
        return;
      }
      setIsFavorite(data.isFavorite);
    } catch (error) {
      console.error("Fehler beim Favorit setzen:", error);
    } finally {
      setIsPending(false);
    }
  };

  return {
    isFavorite,
    isLoading: false,
    toggleFavorite: { mutate, isPending },
  };
}
