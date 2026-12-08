import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AUTH_CHANGE_EVENT } from "../utils/authEvent";
import { useAuthDialog } from "../components/AuthDialogContext";

export function useFavoriteTeam(teamId: string | null) {
  const [isFavorite, setIsFavorite] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const openLogin = useAuthDialog();
  const queryClient = useQueryClient();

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

  // Bei Teamwechsel, Login und Logout: Favorit-Status neu vom Server holen
  useEffect(() => {
    let controller = new AbortController();

    const load = () => {
      controller.abort();
      controller = new AbortController();
      setIsFavorite(false);
      if (!teamId || !localStorage.getItem("authToken")) return;
      fetch(`/api/teams/${teamId}/favorite`, {
        headers: getAuthHeaders(),
        signal: controller.signal,
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data) setIsFavorite(data.isFavorite ?? false);
        })
        .catch((error) => {
          if (error.name !== "AbortError") console.error("Fehler beim Favorit laden:", error);
        });
    };

    load();
    window.addEventListener(AUTH_CHANGE_EVENT, load);
    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, load);
      controller.abort();
    };
  }, [teamId]);

  // Favorit toggeln
  const mutate = async () => {
    if (!teamId) return;
    const token = localStorage.getItem("authToken");
    if (!token) {
      toast("Zum Speichern von Favoriten bitte anmelden.", { action: { label: "Anmelden", onClick: openLogin } });
      return;
    }
    setIsPending(true);
    try {
      const res = await fetch(`/api/teams/${teamId}/favorite`, {
        method: "POST",
        headers: getAuthHeaders(),
      });
      if (res.status === 401) {
        // Token abgelaufen oder ungültig: ausloggen
        localStorage.removeItem("userName");
        localStorage.removeItem("authToken");
        window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
        toast.error("Deine Anmeldung ist abgelaufen.", { action: { label: "Anmelden", onClick: openLogin } });
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setIsFavorite(data.isFavorite);
      // Favoritenliste (Favoritenseite, Sterne, Startseite) neu laden
      void queryClient.invalidateQueries({ queryKey: ["favorites"] });
    } catch (error) {
      console.error("Fehler beim Favorit setzen:", error);
      toast.error("Favorit konnte nicht gespeichert werden.");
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
