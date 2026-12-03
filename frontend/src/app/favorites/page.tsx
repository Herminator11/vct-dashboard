"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { VCT_TEAMS } from "../../constants/teams";
import type { DirectoryTeam, Region } from "../../types";
import { TeamGrid } from "../../components/TeamGrid";
import { BlockSkeleton, EmptyState, ErrorState } from "../../components/States";
import { useAuthDialog } from "../../components/AuthDialogContext";
import { AUTH_CHANGE_EVENT } from "../../utils/authEvent";

type State =
  | { status: "loading" }
  | { status: "loggedOut" }
  | { status: "error" }
  | { status: "ready"; ids: string[] };

export default function FavoritesPage() {
  const openLogin = useAuthDialog();
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let run = 0;
    const load = async () => {
      const current = ++run;
      const set = (next: State) => { if (current === run) setState(next); };
      const token = localStorage.getItem("authToken");
      if (!token) return set({ status: "loggedOut" });
      set({ status: "loading" });
      try {
        // Alle Teams einzeln prüfen, ob sie favorisiert sind
        const results = await Promise.all(
          VCT_TEAMS.map(async (team) => {
            const res = await fetch(`/api/teams/${team.id}/favorite`, { headers: { Authorization: `Bearer ${token}` } });
            if (res.status === 401) throw new Error("401");
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return (await res.json()).isFavorite ? team.id : null;
          }),
        );
        set({ status: "ready", ids: results.filter((id): id is string => id !== null) });
      } catch (error) {
        console.error("Fehler beim Laden der Favoriten:", error);
        set({ status: error instanceof Error && error.message === "401" ? "loggedOut" : "error" });
      }
    };

    load();
    window.addEventListener(AUTH_CHANGE_EVENT, load);
    return () => {
      run++;
      window.removeEventListener(AUTH_CHANGE_EVENT, load);
    };
  }, [attempt]);

  // Übergang bis Task 8: Partnerliste als Verzeichnisteams
  const teams: DirectoryTeam[] = state.status === "ready"
    ? VCT_TEAMS.filter((team) => state.ids.includes(team.id)).map((team) => ({ id: team.id, name: team.name, logo: null, region: team.region as Region, isPartner: true }))
    : [];

  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Favoriten</h1>
      {state.status === "loading" ? (
        <BlockSkeleton className="h-20" />
      ) : state.status === "error" ? (
        <ErrorState message="Die Favoriten konnten nicht geladen werden." onRetry={() => setAttempt((n) => n + 1)} />
      ) : state.status === "loggedOut" ? (
        <EmptyState>
          <p className="mb-3">Melde dich an, um deine Favoriten zu sehen.</p>
          <Button onClick={openLogin}>Anmelden</Button>
        </EmptyState>
      ) : teams.length === 0 ? (
        <EmptyState>
          <p className="mb-3">Noch keine Favoriten. Speichere ein Team auf seiner Seite.</p>
          <Button asChild><Link href="/teams">Zu den Teams</Link></Button>
        </EmptyState>
      ) : (
        <TeamGrid teams={teams} />
      )}
    </>
  );
}
