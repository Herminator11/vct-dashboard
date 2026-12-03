"use client";
import { useParams } from "next/navigation";
import { useMatches } from "../hooks/useMatches";
import { useEvents } from "../hooks/useEvents";
import { REGION_ORDER } from "../lib/dayMatches";
import { MatchList } from "../components/MatchCard";
import { MatchListSkeleton } from "../components/MatchCardSkeleton";
import { EventCard } from "../components/EventCard";
import { BackLink } from "../components/BackLink";
import { TeamLogo } from "../components/TeamLogo";
import { BlockSkeleton, EmptyState, ErrorState } from "../components/States";

export function EventsView() {
  const { eventId } = useParams<{ eventId?: string }>();
  const { events, isLoadingEvents, isError: eventsError, refetch: refetchEvents } = useEvents();
  const event = eventId ? events.find((e) => e.id === eventId) : undefined;
  // Die Region kommt aus der Eventliste; bis sie geladen ist, wird nicht angefragt
  const { eventMatchesByDate, isLoadingMatches, isError, refetch } = useMatches(
    isLoadingEvents ? null : eventId || null,
    event?.region ?? null,
  );

  if (!eventId) {
    return (
      <>
        <h1 className="mb-4 text-2xl font-semibold">Events</h1>
        {isLoadingEvents ? (
          <BlockSkeleton className="h-48" />
        ) : eventsError ? (
          <ErrorState message="Die Events konnten nicht geladen werden." onRetry={() => refetchEvents()} />
        ) : events.length === 0 ? (
          <EmptyState>Aktuell gibt es keine VCT-Events.</EmptyState>
        ) : (
          <div className="space-y-6">
            {REGION_ORDER.map((region) => {
              const inRegion = events.filter((e) => e.region === region);
              if (inRegion.length === 0) return null;
              return (
                <section key={region}>
                  <h2 className="mb-2 font-semibold text-muted-foreground">{region}</h2>
                  <ul className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3">
                    {inRegion.map((e) => <li key={e.id}><EventCard {...e} /></li>)}
                  </ul>
                </section>
              );
            })}
          </div>
        )}
      </>
    );
  }

  const title = event?.name ?? "Event";
  const days = Object.entries(eventMatchesByDate);
  return (
    <>
      <BackLink href="/events">Alle Events</BackLink>
      <div className="mb-6 flex items-center gap-4">
        <TeamLogo src={event?.logo} name={title} size="lg" />
        <h1 className="text-2xl font-semibold wrap-break-word">{title}</h1>
      </div>
      {isLoadingEvents || isLoadingMatches ? (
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
