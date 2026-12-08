import { MatchListSkeleton } from "./MatchCardSkeleton";
import { BlockSkeleton } from "./States";

export function TeamDetailSkeleton() {
  return (
    <div className="space-y-6">
      <BlockSkeleton className="h-24" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2"><MatchListSkeleton rows={5} /></div>
        <BlockSkeleton className="h-80" />
      </div>
    </div>
  );
}
