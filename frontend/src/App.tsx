import { useEffect, useState } from "react";
import { Header } from "./components/Header";
import { HomeView } from "./views/HomeView";
import { TeamsView } from "./views/TeamsView";
import { EventsView } from "./views/EventsView";
import { TeamDetailView } from "./views/TeamDetailView";
import { PlayerDetailView } from "./views/PlayerDetailView";
import { useMatches } from "./hooks/useMatches";
import { useTeamDetails } from "./hooks/useTeamDetails";
import { usePlayerDetails } from "./hooks/usePlayerDetails";
import type { View } from "./types";

function App() {
  const [health, setHealth] = useState<"loading" | "online" | "offline">("loading");
  
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem("theme");
    if (saved) return saved === "dark";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  const [currentView, setCurrentView] = useState<View>("home");
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);

  const { eventMatchesByDate, isLoadingMatches } = useMatches(selectedEventId);
  const { teamInfo, teamRoster, teamMatches, teamUpcoming, isLoadingTeamDetail } = useTeamDetails(selectedTeamId, currentView);  
  const { playerData, isLoadingPlayer } = usePlayerDetails(selectedPlayerId, currentView);

  useEffect(() => {
    localStorage.setItem("theme", isDarkMode ? "dark" : "light");
  }, [isDarkMode]);

  useEffect(() => {
    fetch("http://localhost:3000/api/health")
      .then((res) => res.ok ? setHealth("online") : setHealth("offline"))
      .catch(() => setHealth("offline"));
  }, []);

  return (
    <div className={isDarkMode ? "dark" : ""}>
      <div className="min-h-screen transition-colors duration-500 bg-gray-50 text-gray-900 dark:bg-gray-950 dark:text-white font-sans flex flex-col">
        
        <Header 
          currentView={currentView}
          setCurrentView={setCurrentView}
          setSelectedEventId={setSelectedEventId}
          setSelectedTeamId={setSelectedTeamId}
          setSelectedPlayerId={setSelectedPlayerId}
          isDarkMode={isDarkMode}
          setIsDarkMode={setIsDarkMode}
          health={health}
        />

        <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-12">
          {currentView === "home" && (
            <HomeView setCurrentView={setCurrentView} setSelectedTeamId={setSelectedTeamId} />
          )}

          {currentView === "teams" && (
            <TeamsView
              setSelectedTeamId={setSelectedTeamId}
              setCurrentView={setCurrentView}
            />
          )}

          {currentView === "events" && (
            <EventsView
              selectedEventId={selectedEventId}
              setSelectedEventId={setSelectedEventId}
              eventMatchesByDate={eventMatchesByDate}
              isLoadingMatches={isLoadingMatches}
              setCurrentView={setCurrentView}
              setSelectedTeamId={setSelectedTeamId}
            />
          )}

          {currentView === "team-detail" && selectedTeamId && (
            <TeamDetailView
              teamInfo={teamInfo}
              teamRoster={teamRoster}
              teamMatches={teamMatches}
              teamUpcoming={teamUpcoming}
              isLoadingTeamDetail={isLoadingTeamDetail}
              setCurrentView={setCurrentView}
              setSelectedTeamId={setSelectedTeamId}
              setSelectedPlayerId={setSelectedPlayerId}
            />
          )}

          {currentView === "player-detail" && selectedPlayerId && (
            <PlayerDetailView
              playerData={playerData}
              isLoadingPlayer={isLoadingPlayer}
              setCurrentView={setCurrentView}
              setSelectedPlayerId={setSelectedPlayerId}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;