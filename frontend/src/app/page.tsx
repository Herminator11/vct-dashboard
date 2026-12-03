"use client";
import { MatchList } from "../components/MatchCard";
import { MatchListSkeleton } from "../components/MatchCardSkeleton";
import { EmptyState, ErrorState } from "../components/States";
import { useHomeMatches } from "../hooks/useHomeMatches";

export default function HomeView() {
  const { upcomingMatches, completedMatches, isLoadingHome, isError, refetch } = useHomeMatches();

  const sections = [
    { title: "Kommende Matches", matches: upcomingMatches, empty: "Aktuell sind keine VCT-Matches geplant." },
    { title: "Letzte Ergebnisse", matches: completedMatches, empty: "Es gibt keine aktuellen VCT-Ergebnisse." },
  ];

  return (
    <>
      <h1 className="sr-only">VCT Dashboard: Matches</h1>
      {isError ? (
        <ErrorState message="Die Matches konnten nicht geladen werden." onRetry={() => refetch()} />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {sections.map((section) => (
            <section key={section.title} className="min-w-0">
              <h2 className="mb-3 text-lg font-semibold">{section.title}</h2>
              {isLoadingHome ? <MatchListSkeleton /> : section.matches.length === 0 ? <EmptyState>{section.empty}</EmptyState> : <MatchList matches={section.matches} />}
            </section>
          ))}
        </div>
      )}
    </>
  );
}
