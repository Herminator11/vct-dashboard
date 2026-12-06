"use client";
import { useState } from "react";
import { StarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TeamGrid } from "../components/TeamGrid";
import { BlockSkeleton, EmptyState, ErrorState } from "../components/States";
import { useDebounced } from "../hooks/useSearch";
import { useFavorites } from "../hooks/useFavorites";
import { useTeams } from "../hooks/useTeams";
import type { Region } from "../types";

const REGIONS = ["Alle", "Americas", "EMEA", "Pacific", "China"] as const;

export function TeamsView() {
  const [input, setInput] = useState("");
  const [region, setRegion] = useState<(typeof REGIONS)[number]>("Alle");
  const [partnerOnly, setPartnerOnly] = useState(false);
  const q = useDebounced(input.trim());
  const { teams, total, directoryReady, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError, isLoading, isError, refetch } = useTeams({
    q,
    region: region === "Alle" ? undefined : (region as Region),
    partner: partnerOnly,
  });

  const { ids, pendingIds, toggle } = useFavorites();

  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Teams</h1>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div className="w-full sm:w-72">
          <label htmlFor="team-search" className="mb-1 block text-sm font-semibold">Team suchen</label>
          <Input id="team-search" type="search" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Teamname eingeben" autoComplete="off" />
        </div>
        <div role="group" aria-label="Teamauswahl" className="flex gap-2">
          <Button variant={partnerOnly ? "outline" : "default"} aria-pressed={!partnerOnly} onClick={() => setPartnerOnly(false)}>Alle Teams</Button>
          <Button variant={partnerOnly ? "default" : "outline"} aria-pressed={partnerOnly} onClick={() => setPartnerOnly(true)}>Nur Partner</Button>
        </div>
      </div>
      <Tabs value={region} onValueChange={(value) => setRegion(value as (typeof REGIONS)[number])} className="mb-4 gap-4">
        <TabsList className="max-w-full flex-wrap h-auto!">
          {REGIONS.map((r) => <TabsTrigger key={r} value={r}>{r}</TabsTrigger>)}
        </TabsList>
      </Tabs>

      {!directoryReady && (
        <p role="status" className="mb-3 text-sm text-muted-foreground">Das Teamverzeichnis wird noch aufgebaut. Die Liste kann unvollständig sein.</p>
      )}
      {isLoading ? (
        <BlockSkeleton className="h-40" />
      ) : isError ? (
        <ErrorState message="Die Teams konnten nicht geladen werden." onRetry={() => refetch()} />
      ) : teams.length === 0 ? (
        <EmptyState>Keine Teams gefunden.</EmptyState>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted-foreground" aria-live="polite">{teams.length} von {total} Teams</p>
          <TeamGrid
            teams={teams}
            renderAction={(team) => {
              const isFavorite = ids.has(team.id);
              return (
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute right-2 top-1/2 -translate-y-1/2"
                  aria-pressed={isFavorite}
                  disabled={pendingIds.has(team.id)}
                  aria-label={`${team.name} als Favorit ${isFavorite ? "entfernen" : "speichern"}`}
                  onClick={() => toggle(team.id)}
                >
                  <StarIcon className={isFavorite ? "fill-current text-link" : undefined} />
                </Button>
              );
            }}
          />
          {hasNextPage && (
            <div className="mt-4 flex flex-col items-center gap-2">
              {isFetchNextPageError && <p role="alert" className="text-sm text-link">Weitere Teams konnten nicht geladen werden.</p>}
              <Button variant="outline" disabled={isFetchingNextPage} onClick={() => fetchNextPage()}>
                {isFetchingNextPage ? "Wird geladen …" : "Mehr laden"}
              </Button>
            </div>
          )}
        </>
      )}
    </>
  );
}
