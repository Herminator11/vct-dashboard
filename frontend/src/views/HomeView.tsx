"use client";
import { useRouter } from "next/navigation";
import { MatchCard } from "../components/MatchCard";
import { MatchCardSkeleton } from "../components/MatchCardSkeleton"; // 1. Importiere dein Skeleton!
import { useHomeMatches } from "../hooks/useHomeMatches";

export function HomeView() {
  const router = useRouter();
  const { upcomingMatches, completedMatches, isLoadingHome } = useHomeMatches();

  return (
    <div className="animate-in fade-in duration-500">
      {/* Hero-Sektion */}
      <div className="flex flex-col items-center justify-center text-center py-12 mb-8 bg-linear-to-b from-transparent to-white/50 dark:to-gray-900/50 rounded-3xl">
        <h2 className="text-4xl md:text-6xl font-black mb-4 tracking-tight">
          Dein ultimativer <br/>
          <span className="text-red-500">VCT Match</span> Hub.
        </h2>
        <p className="text-gray-500 dark:text-gray-400 max-w-2xl mb-8">
          Verfolge deine Lieblingsteams, checke die neuesten Turnier-Ergebnisse und verpasse kein Match der Valorant Champions Tour.
        </p>
        <div className="flex gap-4">
          <button onClick={() => router.push("/teams")} className="px-8 py-3 bg-red-500 text-white font-bold rounded-full hover:bg-red-600 hover:shadow-[0_0_20px_rgba(239,68,68,0.4)] transition-all">
            Teams entdecken
          </button>
        </div>
      </div>

      {/* Grid 2 columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Grid 1: Upcoming Matches */}
        <div className="bg-white dark:bg-gray-900 p-6 md:p-8 rounded-3xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-2xl font-black text-gray-900 dark:text-white flex items-center gap-3">
              <span className="w-3 h-3 rounded-full bg-red-500 animate-pulse"></span> Kommende Matches
            </h3>
          </div>

          {/* Loading Skeleton */}
          {isLoadingHome ? (
            <div className="flex flex-col gap-4">
              {[1, 2, 3].map(i => <MatchCardSkeleton key={i} />)}
            </div>
          ) : upcomingMatches.length === 0 ? (
            <p className="text-gray-500 dark:text-gray-400 py-8 text-center bg-gray-50 dark:bg-gray-950 rounded-2xl">
              Aktuell keine VCT-Matches geplant.
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              {upcomingMatches.map(match => <MatchCard key={match.id} {...match} />)}
            </div>
          )}
        </div>

        {/* Grid 2: Completed Matches */}
        <div className="bg-white dark:bg-gray-900 p-6 md:p-8 rounded-3xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-2xl font-black text-gray-900 dark:text-white flex items-center gap-3">
              <span className="w-3 h-3 rounded-full bg-gray-400"></span> Letzte Ergebnisse
            </h3>
          </div>

          {/* Loading Skeleton */}
          {isLoadingHome ? (
            <div className="flex flex-col gap-4">
              {[1, 2, 3].map(i => <MatchCardSkeleton key={i} />)}
            </div>
          ) : completedMatches.length === 0 ? (
            <p className="text-gray-500 dark:text-gray-400 py-8 text-center bg-gray-50 dark:bg-gray-950 rounded-2xl">
              Keine aktuellen VCT-Ergebnisse gefunden.
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              {completedMatches.map(match => <MatchCard key={match.id} {...match} />)}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}