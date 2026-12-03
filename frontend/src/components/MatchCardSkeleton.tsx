/** Hat die Form einer Match-Liste */
export function MatchListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Wird geladen" className="divide-y rounded-lg border bg-card">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="animate-pulse space-y-2 p-3">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <div className="h-8 rounded-md bg-muted" />
            <div className="h-5 w-12 rounded-md bg-muted" />
            <div className="h-8 rounded-md bg-muted" />
          </div>
          <div className="mx-auto h-4 w-24 rounded-md bg-muted" />
        </div>
      ))}
    </div>
  );
}

// Nur noch für die ungenutzte views/HomeView.tsx
export function MatchCardSkeleton() {
  return <MatchListSkeleton rows={1} />;
}
