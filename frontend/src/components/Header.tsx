import { SearchBar } from "./SearchBar";
import { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { AUTH_CHANGE_EVENT } from "../utils/authEvent";

export function Header({
  userName,
  onLogin,
  onLogout,
}: {
  health: "loading" | "online" | "offline";
  userName: string | null;
  onLogin: (name: string) => void;
  onLogout: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const [showLogin, setShowLogin] = useState(false);
  const [formData, setFormData] = useState({ username: "", password: "" });

  const handleAuth = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    try {
      const response = await fetch("/api/auth/login", {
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
        if (data.token) {
          localStorage.setItem("authToken", data.token);
        }
        window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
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
    if (pathname === "/teams") return "teams";
    if (pathname === "/events") return "events";
    if (pathname === "/favorites") return "favorites";
    return "home";
  };

  const navItems = [
    { label: "Home", path: "/", key: "home" },
    { label: "Teams", path: "/teams", key: "teams" },
    { label: "Events", path: "/events", key: "events" },
    { label: "★ Favoriten", path: "/favorites", key: "favorites" },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-gray-950/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-800 transition-colors duration-500">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between gap-8">
          <div
            onClick={() => router.push("/")}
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
            {navItems.map((item) => (
              <button
                key={item.key}
                onClick={() => router.push(item.path)}
                className={`px-4 py-2 rounded-xl font-bold transition-all ${
                  getView() === item.key
                    ? item.key === "favorites"
                      ? "bg-yellow-500/10 text-yellow-500"
                      : "bg-red-500/10 text-red-500"
                    : "text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-4 border-l border-gray-200 dark:border-gray-800 pl-6 ml-2">
            {userName ? (
              <div className="flex items-center gap-3">
                <span className="font-bold text-gray-700 dark:text-gray-300">
                  Hi, {userName}
                </span>
                <button
                  onClick={() => {
                    onLogout();
                    localStorage.removeItem("userName");
                    localStorage.removeItem("authToken");
                    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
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
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="p-2 rounded-xl text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all"
          >
            {theme === "dark" ? "☀️" : "🌙"}
          </button>
        </div>
      </header>

      {showLogin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl w-full max-w-md p-8 shadow-2xl relative animate-in zoom-in-95 duration-200">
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
                type="submit"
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
