import type { MatchProps } from "../components/MatchCard";
import { MatchCard } from "../components/MatchCard";
import { EventCard } from "../components/EventCard";
import { TRACKED_EVENTS } from "../constants/events";

interface EventsViewProps {
  selectedEventId: string | null;
  setSelectedEventId: (id: string | null) => void;
  eventMatchesByDate: Record<string, MatchProps[]>;
  isLoadingMatches: boolean;
  setCurrentView: (view: any) => void;
  setSelectedTeamId: (id: string | null) => void;
}

export function EventsView({ selectedEventId, setSelectedEventId, eventMatchesByDate, isLoadingMatches, setCurrentView, setSelectedTeamId }: EventsViewProps) {
  return (
    <div className="animate-in fade-in duration-300">
      {!selectedEventId ? (
        <>
          <div className="mb-10 text-center md:text-left"><h2 className="text-3xl font-bold uppercase tracking-wider text-gray-900 dark:text-gray-100 mb-2">Turniere & Events</h2></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {TRACKED_EVENTS.map((event) => <EventCard key={event.id} {...event} onClick={(id) => setSelectedEventId(id)} />)}
          </div>
        </>
      ) : (
        <div className="animate-in slide-in-from-right-8 duration-300">
          <button onClick={() => setSelectedEventId(null)} className="flex items-center gap-2 text-gray-500 hover:text-red-500 font-semibold mb-8 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg> Zurück zur Übersicht
          </button>
          <div className="mb-10 flex items-center gap-6">
            <img src={TRACKED_EVENTS.find(e => e.id === selectedEventId)?.logo} alt="Event Logo" className="w-20 h-20 object-contain drop-shadow-md dark:drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]" />
            <div>
              <h2 className="text-3xl md:text-4xl font-black tracking-tight text-gray-900 dark:text-white">{TRACKED_EVENTS.find(e => e.id === selectedEventId)?.name}</h2>
              <p className="text-gray-500 font-medium mt-1">Match Hub</p>
            </div>
          </div>
          {isLoadingMatches ? (
            <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-red-500"></div></div>
          ) : Object.keys(eventMatchesByDate).length === 0 ? (
            <div className="text-center py-20 text-gray-500 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800">Keine Matches gefunden.</div>
          ) : (
            <div className="space-y-12">
              {Object.entries(eventMatchesByDate).map(([date, matches]) => (
                <div key={date}>
                  <div className="flex items-center gap-4 mb-4">
                    <h3 className="text-lg font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wide">{date}</h3>
                    <div className="flex-1 h-px bg-gray-200 dark:bg-gray-800"></div>
                  </div>
                  <div className="flex flex-col gap-3">
                    {matches.map((match) => <MatchCard key={match.id} {...match} setCurrentView={setCurrentView} setSelectedTeamId={setSelectedTeamId} />)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}