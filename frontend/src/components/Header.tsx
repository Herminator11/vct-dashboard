import { useLocation, useNavigate } from "react-router-dom";
import { SearchBar } from "./SearchBar";
import { useState } from "react";

export function Header({
  userName,
  onLogin,
  onLogout,
}: {
  isDarkMode: boolean;
  setIsDarkMode: React.Dispatch<React.SetStateAction<boolean>>;
  health: "loading" | "online" | "offline";
  userName: string | null;
  onLogin: (name: string) => void;
  onLogout: () => void;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const currentPath = location.pathname;

  const [showLogin, setShowLogin] = useState(false);
  const [formData, setFormData] = useState({ username: "", password: "" });

  const handleAuth = async (e?: React.FormEvent) => {
    // Verhindert, dass die Seite beim Drücken von Enter neu lädt!
    if (e) e.preventDefault();

    try {
      const response = await fetch("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: formData.username,
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (data.success) {
        const validName = data.user ? data.user.username : data.username;
        onLogin(validName);
        localStorage.setItem("userName", validName);
        setShowLogin(false);
        setFormData({ username: "", password: "" });
      } else {
        alert(data.message);
      }
    } catch (error) {
      console.error("Fehler beim Login:", error);
      alert("Server ist nicht erreichbar!");
    }
  };

  const getView = () => {
    if (currentPath === "/teams") return "teams";
    if (currentPath === "/events") return "events";
    return "home";
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-gray-950/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-800 transition-colors duration-500">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between gap-8">
          <div
            onClick={() => navigate("/")}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="w-10 h-10 bg-red-500 rounded-xl flex items-center justify-center transform group-hover:rotate-12 transition-transform shadow-lg shadow-red-500/20">
              <span className="text-white font-black text-xl">V</span>
            </div>
            <span className="text-xl font-black tracking-tight text-gray-900 dark:text-white">
              VCT<span className="text-red-500">DASH</span>
            </span>
          </div>

          <div className="flex-1 max-w-xl">
            <SearchBar />
          </div>

          <nav className="flex items-center gap-1">
            <button
              onClick={() => navigate("/")}
              className={`px-4 py-2 rounded-xl font-bold transition-all ${getView() === "home" ? "bg-red-500/10 text-red-500" : "text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"}`}
            >
              Home
            </button>
            <button
              onClick={() => navigate("/teams")}
              className={`px-4 py-2 rounded-xl font-bold transition-all ${getView() === "teams" ? "bg-red-500/10 text-red-500" : "text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"}`}
            >
              Teams
            </button>
            <button
              onClick={() => navigate("/events")}
              className={`px-4 py-2 rounded-xl font-bold transition-all ${getView() === "events" ? "bg-red-500/10 text-red-500" : "text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"}`}
            >
              Events
            </button>
          </nav>

          <div className="flex items-center gap-4 border-l border-gray-200 dark:border-gray-800 pl-6 ml-2">
            {/* --- LOGIN POPUP --- */}
            {userName ? (
              <div className="flex items-center gap-3">
                <span className="font-bold text-gray-700 dark:text-gray-300">
                  Hi, {userName}
                </span>
                <button
                  onClick={() => {
                    onLogout();
                    localStorage.removeItem("userName"); // <-- Löscht das Gedächtnis
                  }}
                  className="bg-gray-200 hover:bg-gray-300 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-900 dark:text-white px-4 py-2 rounded-xl font-bold transition-colors text-sm"
                >
                  Logout
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowLogin(true)}
                className="bg-red-600 hover:bg-red-700 text-white px-5 py-2 rounded-xl font-bold transition-colors shadow-sm hover:shadow-md"
              >
                Sign in
              </button>
            )}
          </div>
        </div>
      </header>

      {/* --- POP-UP --- */}
      {showLogin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl w-full max-w-md p-8 shadow-2xl relative animate-in zoom-in-95 duration-200">
            {/* Schließen-Button oben rechts */}
            <button
              onClick={() => setShowLogin(false)}
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>

            <h2 className="text-3xl font-black mb-2 text-gray-900 dark:text-white tracking-tight">
              Willkommen
            </h2>
            <p className="text-gray-500 dark:text-gray-400 mb-8">
              Melde dich an oder erstelle automatisch ein neues Konto.
            </p>

            <form onSubmit={handleAuth} className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                  Nutzername
                </label>
                <input
                  type="text"
                  value={formData.username}
                  placeholder="z.B. Herbie"
                  className="w-full p-3.5 rounded-xl border border-gray-200 dark:border-gray-700 dark:bg-gray-800 focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all text-gray-900 dark:text-white"
                  onChange={(e) =>
                    setFormData({ ...formData, username: e.target.value })
                  }
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                  Passwort
                </label>
                <input
                  type="password"
                  value={formData.password}
                  placeholder="••••••••"
                  className="w-full p-3.5 rounded-xl border border-gray-200 dark:border-gray-700 dark:bg-gray-800 focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all text-gray-900 dark:text-white"
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                />
              </div>

              <button
                type="submit" // WICHTIG: Das sagt dem Formular, dass dieser Button absendet
                className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-4 rounded-xl transition-all shadow-lg hover:shadow-red-600/30 mt-4 text-lg"
              >
                Login / Registrieren
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
