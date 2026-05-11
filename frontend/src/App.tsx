import { useEffect, useState } from "react";
import { Routes, Route } from "react-router-dom";
import { Header } from "./components/Header";
import { HomeView } from "./views/HomeView";
import { TeamsView } from "./views/TeamsView";
import { EventsView } from "./views/EventsView";
import { TeamDetailView } from "./views/TeamDetailView";
import { PlayerDetailView } from "./views/PlayerDetailView";

function App() {
  const [health, setHealth] = useState<"loading" | "online" | "offline">("loading");
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem("theme");
    if (saved) return saved === "dark";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });
  const [userName, setUserName] = useState<string | null>(() => {
    return localStorage.getItem("userName");
  });

  useEffect(() => {
    localStorage.setItem("theme", isDarkMode ? "dark" : "light");
  }, [isDarkMode]);

  useEffect(() => {
    if (userName) {
      localStorage.setItem("userName", userName);
    } else {
      localStorage.removeItem("userName");
    }
  }, [userName]);

  useEffect(() => {
    fetch("http://localhost:3000/api/health")
      .then((res) => res.ok ? setHealth("online") : setHealth("offline"))
      .catch(() => setHealth("offline"));
  }, []);

  return (
    <div className={isDarkMode ? "dark" : ""}>
      <div className="min-h-screen transition-colors duration-500 bg-gray-50 text-gray-900 dark:bg-gray-950 dark:text-white font-sans flex flex-col">
        <Header isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode} health={health} userName={userName} onLogin={setUserName} onLogout={() => setUserName(null)} />
        <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-12">
          <Routes>
            <Route path="/" element={<HomeView />} />
            <Route path="/teams" element={<TeamsView />} />
            <Route path="/events" element={<EventsView />} />
            <Route path="/events/:eventId" element={<EventsView />} />
            <Route path="/teams/:teamId" element={<TeamDetailView />} />
            <Route path="/players/:playerId" element={<PlayerDetailView />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default App;
