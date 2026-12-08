"use client";
import { useState } from "react";
import { MatchList } from "../components/MatchCard";
import { MatchListSkeleton } from "../components/MatchCardSkeleton";
import { EmptyState, ErrorState } from "../components/States";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { useFavorites } from "../hooks/useFavorites";
import { toMatchProps, useDayMatches, type Day } from "../hooks/useDayMatches";

const DAYS: { value: Day; label: string }[] = [
  { value: "yesterday", label: "Gestern" },
  { value: "today", label: "Heute" },
  { value: "tomorrow", label: "Morgen" },
];

const countLabel = (count: number) => `${count} ${count === 1 ? "Match" : "Matches"}`;

function DayMatches({ day }: { day: Day }) {
  // "Deine Teams" gibt es nur für angemeldete Nutzer
  const { ids, isLoggedIn } = useFavorites();
  const { groups, favorites, isLoading, isError, refetch, directoryReady, truncated } = useDayMatches(day, isLoggedIn ? ids : undefined);

  if (isError) return <ErrorState message="Die Matches konnten nicht geladen werden." onRetry={() => refetch()} />;
  if (isLoading) return <MatchListSkeleton rows={5} />;

  return (
    <div className="space-y-6">
      {!directoryReady && (
        <p role="status" className="rounded-lg border bg-card p-3 text-sm text-muted-foreground">
          Teamliste wird geladen, Logos und Links folgen.
        </p>
      )}
      {truncated && (
        <p role="status" className="text-sm text-muted-foreground">
          Nicht alle Matches dieses Tages konnten geladen werden.
        </p>
      )}
      {favorites.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold">Deine Teams</h2>
          <MatchList matches={favorites.map(toMatchProps)} />
        </section>
      )}
      {groups.length === 0 ? (
        !truncated && <EmptyState>An diesem Tag spielt niemand.</EmptyState>
      ) : (
        groups.map(({ region, matches }) => {
          const live = matches.filter((m) => m.status === "live").length;
          return (
            <details key={region} open className="group">
              <summary className="mb-3 cursor-pointer rounded-md py-1 text-lg font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                <h2 className="inline">{region}</h2>
                <span className="font-normal text-muted-foreground">
                  {` · ${countLabel(matches.length)}`}
                  {live > 0 && ` · ${live} live`}
                </span>
              </summary>
              <MatchList matches={matches.map(toMatchProps)} />
            </details>
          );
        })
      )}
    </div>
  );
}

export default function HomePage() {
  const [day, setDay] = useState<Day>("today");

  return (
    <>
      <h1 className="sr-only">VCT Dashboard: Matches des Tages</h1>
      <Tabs value={day} onValueChange={(value) => setDay(value as Day)}>
        <TabsList aria-label="Tag auswählen" className="mb-4">
          {DAYS.map(({ value, label }) => (
            <TabsTrigger key={value} value={value} className="px-4">
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        {DAYS.map(({ value }) => (
          <TabsContent key={value} value={value}>
            <DayMatches day={value} />
          </TabsContent>
        ))}
      </Tabs>
    </>
  );
}
