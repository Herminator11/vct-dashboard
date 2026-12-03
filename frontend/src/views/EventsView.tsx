"use client";
import { useParams } from "next/navigation";
import { useMatches } from "../hooks/useMatches";
import { MatchList } from "../components/MatchCard";
import { MatchListSkeleton } from "../components/MatchCardSkeleton";
import { EventCard } from "../components/EventCard";
import { BackLink } from "../components/BackLink";
import { TeamLogo } from "../components/TeamLogo";
import { EmptyState, ErrorState } from "../components/States";
import { TRACKED_EVENTS } from "../constants/events";

export function EventsView() {
  const { eventId } = useParams<{ eventId?: string }>();
  const { eventMatchesByDate, isLoadingMatches, isError, refetch } = useMatches(eventId || null);
  const event = eventId ? TRACKED_EVENTS.find((e) => e.id === eventId) : undefined;

  if (!event) {
    return (
      <>
        <h1 className="mb-4 text-2xl font-semibold">Events</h1>
        <ul className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3">
          {TRACKED_EVENTS.map((e) => <li key={e.id}><EventCard {...e} /></li>)}
        </ul>
      </>
    );
  }

  const days = Object.entries(eventMatchesByDate);
  return (
    <>
      <BackLink href="/events">Alle Events</BackLink>
      <div className="mb-6 flex items-center gap-4">
        <TeamLogo src={event.logo} name={event.name} size="lg" />
        <h1 className="text-2xl font-semibold">{event.name}</h1>
      </div>
      {isLoadingMatches ? (
        <MatchListSkeleton rows={5} />
      ) : isError ? (
        <ErrorState message="Die Matches dieses Events konnten nicht geladen werden." onRetry={() => refetch()} />
      ) : days.length === 0 ? (
        <EmptyState>Für dieses Event gibt es noch keine Matches.</EmptyState>
      ) : (
        <div className="space-y-6">
          {days.map(([date, matches]) => (
            <section key={date}>
              <h2 className="mb-2 font-semibold text-muted-foreground">{date}</h2>
              <MatchList matches={matches} />
            </section>
          ))}
        </div>
      )}
    </>
  );
}
