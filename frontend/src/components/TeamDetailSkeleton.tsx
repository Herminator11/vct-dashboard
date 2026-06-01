import { MatchCardSkeleton } from "./MatchCardSkeleton";

export function TeamDetailSkeleton() {
  return (
    <div className="animate-pulse space-y-10">
      
      {/* 1. HEADER SKELETON (Logo & Name) */}
      <div className="flex flex-col md:flex-row items-center md:items-start gap-6 bg-white dark:bg-gray-900 p-8 rounded-3xl border border-gray-200 dark:border-gray-800 shadow-sm">
        <div className="w-32 h-32 bg-gray-300 dark:bg-gray-800 rounded-3xl"></div>
        <div className="space-y-4 w-full md:w-1/2 text-center md:text-left mt-4 md:mt-0">
          <div className="h-10 bg-gray-300 dark:bg-gray-800 rounded w-3/4 mx-auto md:mx-0"></div>
          <div className="h-4 bg-gray-300 dark:bg-gray-800 rounded w-1/3 mx-auto md:mx-0"></div>
        </div>
      </div>

      {/* 2. GRID SKELETON (Links Roster, Rechts Matches) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* LINKE SPALTE: ROSTER */}
        <div className="lg:col-span-1 space-y-10">
          <div>
            <div className="h-6 bg-gray-300 dark:bg-gray-800 rounded w-1/2 mb-5"></div>
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-4 space-y-6">
              {/* Fake Spieler-Reihen */}
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gray-300 dark:bg-gray-800 rounded-full"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-300 dark:bg-gray-800 rounded w-3/4"></div>
                    <div className="h-3 bg-gray-300 dark:bg-gray-800 rounded w-1/4"></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RECHTE SPALTE: MATCHES */}
        <div className="lg:col-span-2 space-y-10">
          <div>
            <div className="h-6 bg-gray-300 dark:bg-gray-800 rounded w-1/4 mb-5"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <MatchCardSkeleton key={i} />
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}