import type { Dispatch, SetStateAction } from "react";
import { SearchBar } from "./SearchBar";

interface HeaderProps {
  currentView: string;
  setCurrentView: (view: "home" | "teams" | "events" | "team-detail" | "player-detail") => void;
  setSelectedEventId: (id: string | null) => void;
  setSelectedTeamId: (id: string | null) => void;
  setSelectedPlayerId: (id: string | null) => void;
  isDarkMode: boolean;
  setIsDarkMode: Dispatch<SetStateAction<boolean>>;
  health: "loading" | "online" | "offline";
}

export function Header({ currentView, setCurrentView, setSelectedEventId, setSelectedTeamId, isDarkMode, setIsDarkMode, health }: HeaderProps) {
  return (
    <header className="sticky top-0 z-50 bg-white/80 dark:bg-gray-950/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-800">
      <div className="max-w-7xl mx-auto px-6 h-20 flex justify-between items-center">
        <button onClick={() => { setCurrentView("home"); setSelectedEventId(null); setSelectedTeamId(null); }} className="text-2xl font-black tracking-tight hover:scale-105 transition-transform text-left focus:outline-none shrink-0">
          <span className="text-red-500">VALORANT</span> <span className="text-gray-900 dark:text-gray-200">ESPORTS</span>
        </button>
        <div className="flex-1 max-w-md mx-8 hidden md:block">
          <SearchBar setCurrentView={setCurrentView} setSelectedEventId={setSelectedEventId} setSelectedTeamId={setSelectedTeamId} />
        </div>
        <div className="flex items-center gap-6 shrink-0">
          <nav className="hidden md:flex items-center gap-6 font-semibold text-sm">
            <button onClick={() => { setCurrentView("teams"); setSelectedEventId(null); setSelectedTeamId(null); }} className={`transition-colors hover:text-red-500 ${currentView === "teams" ? "text-red-500" : "text-gray-600 dark:text-gray-300"}`}>Teams</button>
            <button onClick={() => { setCurrentView("events"); setSelectedEventId(null); setSelectedTeamId(null); }} className={`transition-colors hover:text-red-500 ${currentView === "events" ? "text-red-500" : "text-gray-600 dark:text-gray-300"}`}>Events</button>
          </nav>
          <div className="flex items-center gap-4 border-l border-gray-200 dark:border-gray-800 pl-6">
            <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 rounded-full bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:scale-110 transition-transform">
              {isDarkMode ? "☀️" : "🌙"}
            </button>
            <div title={`API Status: ${health}`} className="flex items-center justify-center w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
              {health === "loading" && <span className="w-3 h-3 rounded-full bg-yellow-500 animate-pulse"></span>}
              {health === "online" && <span className="w-3 h-3 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]"></span>}
              {health === "offline" && <span className="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]"></span>}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}