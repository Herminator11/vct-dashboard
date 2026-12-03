"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { TeamGrid } from "../../components/TeamGrid";
import { BlockSkeleton, EmptyState, ErrorState } from "../../components/States";
import { useAuthDialog } from "../../components/AuthDialogContext";
import { useFavorites } from "../../hooks/useFavorites";

export default function FavoritesPage() {
  const openLogin = useAuthDialog();
  const { teams, isReady, isLoggedIn, isLoading, isError, refetch } = useFavorites();

  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Favoriten</h1>
      {!isReady || isLoading ? (
        <BlockSkeleton className="h-20" />
      ) : !isLoggedIn ? (
        <EmptyState>
          <p className="mb-3">Melde dich an, um deine Favoriten zu sehen.</p>
          <Button onClick={openLogin}>Anmelden</Button>
        </EmptyState>
      ) : isError ? (
        <ErrorState message="Die Favoriten konnten nicht geladen werden." onRetry={() => refetch()} />
      ) : teams.length === 0 ? (
        <EmptyState>
          <p className="mb-3">Noch keine Favoriten. Speichere ein Team auf seiner Seite oder in der Teamliste.</p>
          <Button asChild><Link href="/teams">Zu den Teams</Link></Button>
        </EmptyState>
      ) : (
        <TeamGrid teams={teams} />
      )}
    </>
  );
}
