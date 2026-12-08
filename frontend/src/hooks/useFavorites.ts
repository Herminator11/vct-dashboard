import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuthDialog } from "../components/AuthDialogContext";
import type { DirectoryTeam } from "../types";
import { AUTH_CHANGE_EVENT } from "../utils/authEvent";

const EMPTY: DirectoryTeam[] = [];

// Abgelaufenes oder ungültiges Token: ausloggen
function logout() {
  localStorage.removeItem("userName");
  localStorage.removeItem("authToken");
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

const hasToken = () => !!localStorage.getItem("authToken");
const noopSubscribe = () => () => {};
function subscribeAuth(callback: () => void) {
  window.addEventListener(AUTH_CHANGE_EVENT, callback);
  return () => window.removeEventListener(AUTH_CHANGE_EVENT, callback);
}

export function useFavorites() {
  const queryClient = useQueryClient();
  const openLogin = useAuthDialog();
  // Server-Snapshot false, damit Server- und Client-HTML übereinstimmen
  const isLoggedIn = useSyncExternalStore(subscribeAuth, hasToken, () => false);
  const isReady = useSyncExternalStore(noopSubscribe, () => true, () => false);

  useEffect(() => {
    // Login/Logout/Kontowechsel: nie Favoriten eines anderen Nutzers weiterzeigen
    const sync = () => {
      if (hasToken()) void queryClient.invalidateQueries({ queryKey: ["favorites"] });
      else queryClient.removeQueries({ queryKey: ["favorites"] });
    };
    window.addEventListener(AUTH_CHANGE_EVENT, sync);
    return () => window.removeEventListener(AUTH_CHANGE_EVENT, sync);
  }, [queryClient]);

  const query = useQuery({
    queryKey: ["favorites"],
    enabled: isLoggedIn,
    retry: 1,
    staleTime: 30_000,
    queryFn: async ({ signal }): Promise<DirectoryTeam[]> => {
      const token = localStorage.getItem("authToken");
      const res = await fetch("/api/favorites", { headers: { Authorization: `Bearer ${token}` }, signal });
      if (res.status === 401) {
        logout();
        throw new Error("401");
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()).teams as DirectoryTeam[];
    },
  });

  // Laufende Anfragen pro Team: ein zweiter Klick darf keine zweite Anfrage auslösen
  const inFlight = useRef(new Set<string>());
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(new Set());

  const teams = isLoggedIn ? (query.data ?? EMPTY) : EMPTY;
  const ids = useMemo(() => new Set(teams.map((team) => team.id)), [teams]);

  const toggle = useCallback(
    async (id: string) => {
      const token = localStorage.getItem("authToken");
      if (!token) {
        openLogin();
        return;
      }
      if (inFlight.current.has(id)) return;
      inFlight.current.add(id);
      setPendingIds(new Set(inFlight.current));
      try {
        const res = await fetch(`/api/teams/${id}/favorite`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          logout();
          toast.error("Deine Anmeldung ist abgelaufen.", { action: { label: "Anmelden", onClick: openLogin } });
          return;
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        await queryClient.invalidateQueries({ queryKey: ["favorites"] });
      } catch (error) {
        console.error("Fehler beim Favorit setzen:", error);
        toast.error("Favorit konnte nicht gespeichert werden.");
      } finally {
        inFlight.current.delete(id);
        setPendingIds(new Set(inFlight.current));
      }
    },
    [openLogin, queryClient],
  );

  return {
    ids,
    pendingIds,
    teams,
    isLoggedIn,
    // false bis der Anmeldestatus nach dem Mount gelesen wurde
    isReady,
    toggle,
    isLoading: isLoggedIn && query.isLoading,
    isError: isLoggedIn && query.isError,
    refetch: query.refetch,
  };
}
