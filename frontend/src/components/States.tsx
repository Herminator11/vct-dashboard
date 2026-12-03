import { Button } from "@/components/ui/button";

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-lg border border-destructive p-6 text-center">
      <p className="font-semibold text-link">{message}</p>
      <Button variant="outline" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return <div className="rounded-lg border border-dashed p-6 text-center text-muted-foreground">{children}</div>;
}

export function BlockSkeleton({ className = "h-32" }: { className?: string }) {
  return <div role="status" aria-label="Wird geladen" className={`animate-pulse rounded-lg bg-muted ${className}`} />;
}
