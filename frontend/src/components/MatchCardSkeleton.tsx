export function MatchCardSkeleton() {
  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl p-6 animate-pulse flex flex-col justify-between h-40">
      {/* Top Row: Turnier-Name Platzhalter */}
      <div className="h-4 bg-gray-300 dark:bg-gray-700 rounded w-1/3 mb-4"></div>
      
      {/* Middle Row: Teams und Scores Silhouette */}
      <div className="flex items-center justify-between my-2">
        <div className="flex items-center gap-3 w-2/5">
          <div className="w-8 h-8 rounded-full bg-gray-300 dark:bg-gray-700"></div>
          <div className="h-5 bg-gray-300 dark:bg-gray-700 rounded w-2/3"></div>
        </div>
        <div className="h-6 bg-gray-300 dark:bg-gray-700 rounded w-10"></div>
        <div className="flex items-center justify-end gap-3 w-2/5">
          <div className="h-5 bg-gray-300 dark:bg-gray-700 rounded w-2/3"></div>
          <div className="w-8 h-8 rounded-full bg-gray-300 dark:bg-gray-700"></div>
        </div>
      </div>

      {/* Bottom Row: Zeit / ETA */}
      <div className="h-3 bg-gray-300 dark:bg-gray-700 rounded w-1/4 mt-4 self-center"></div>
    </div>
  );
}