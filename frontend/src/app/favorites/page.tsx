"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getTeamLogoPath } from "../../utils/teamLogo";
import { VCT_TEAMS } from "../../constants/teams";

interface FavoriteTeam {
  id: string;
  teamId: string;
  createdAt: string;
}

export default function FavoritesPage() {
  const router = useRouter();
  const [favorites, setFavorites] = useState<FavoriteTeam[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      setIsLoading(false);
      setIsLoggedIn(false);
      return;
    }
    setIsLoggedIn(true);

    // Alle Teams prüfen ob sie favorisiert sind
    const checkFavorites = async () => {
      try {
        const results = await Promise.all(
          VCT_TEAMS.map(async (team) => {
            const res = await fetch(`/api/teams/${team.id}/favorite`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            const data = await res.json();
            return data.isFavorite ? { id: team.id, teamId: team.id, createdAt: "" } : null;
          })
        );
        setFavorites(results.filter(Boolean) as FavoriteTeam[]);
      } catch (error) {
        console.error("Fehler beim Laden der Favoriten:", error);
      } finally {
        setIsLoading(false);
      }
    };

    checkFavorites();
  }, []);

  const favoriteTeams = VCT_TEAMS.filter((team) =>
    favorites.some((fav) => fav.teamId === team.id)
  );

  if (isLoading) {
    return (
      <div className="animate-in fade-in duration-500">
        <div className="mb-10">
          <div className="h-10 w-48 bg-gray-200 dark:bg-gray-800 rounded-2xl animate-pulse mb-3" />
          <div className="h-5 w-72 bg-gray-100 dark:bg-gray-800 rounded-xl animate-pulse" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-48 bg-gray-100 dark:bg-gray-800 rounded-3xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="animate-in fade-in duration-500 flex flex-col items-center justify-center py-32 text-center">
        <div className="w-20 h-20 bg-red-100 dark:bg-red-900/20 rounded-3xl flex items-center justify-center mb-6">
          <svg className="w-10 h-10 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </div>
        <h2 className="text-3xl font-black text-gray-900 dark:text-white mb-3">Nicht eingeloggt</h2>
        <p className="text-gray-500 dark:text-gray-400 mb-8 max-w-md">
          Bitte melde dich an um deine Favoriten zu sehen und zu verwalten.
        </p>
      </div>
    );
  }

  return (
    <div className="animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
        <div>
          <h2 className="text-4xl font-black text-gray-900 dark:text-white tracking-tight mb-2 flex items-center gap-3">
            <span className="text-yellow-500">★</span> Meine Favoriten
          </h2>
          <p className="text-gray-500 dark:text-gray-400">
            {favoriteTeams.length > 0
              ? `${favoriteTeams.length} ${favoriteTeams.length === 1 ? "Team" : "Teams"} gespeichert`
              : "Noch keine Teams gespeichert"}
          </p>
        </div>
      </div>

      {favoriteTeams.length === 0 ? (
        /* Empty State */
        <div className="flex flex-col items-center justify-center py-24 text-center bg-white dark:bg-gray-900 rounded-3xl border border-gray-200 dark:border-gray-800">
          <div className="w-20 h-20 bg-yellow-100 dark:bg-yellow-900/20 rounded-3xl flex items-center justify-center mb-6">
            <span className="text-4xl">★</span>
          </div>
          <h3 className="text-2xl font-black text-gray-900 dark:text-white mb-3">
            Du hast noch keine Teams als Favoriten gespeichert
          </h3>
          <p className="text-gray-500 dark:text-gray-400 max-w-md mb-8">
            Besuche eine Team-Seite und klicke auf den Stern um Teams zu deinen Favoriten hinzuzufügen.
          </p>
          <button
            onClick={() => router.push("/teams")}
            className="px-8 py-3 bg-red-500 text-white font-bold rounded-full hover:bg-red-600 hover:shadow-[0_0_20px_rgba(239,68,68,0.4)] transition-all"
          >
            Teams entdecken
          </button>
        </div>
      ) : (
        /* Favoriten Grid */
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {favoriteTeams.map((team) => (
            <button
              key={team.id}
              onClick={() => router.push(`/teams/${team.id}`)}
              className="group relative flex flex-col items-center p-6 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl hover:border-yellow-400 dark:hover:border-yellow-500 hover:shadow-xl hover:shadow-yellow-500/10 transition-all duration-300 transform hover:-translate-y-1"
            >
              {/* Stern Badge */}
              <span className="absolute top-3 right-3 text-yellow-500 text-sm">★</span>

              <div className="w-24 h-24 mb-6 relative flex items-center justify-center">
                <img
                  src={getTeamLogoPath(team.name)}
                  alt={team.name}
                  className="max-w-full max-h-full object-contain drop-shadow-sm group-hover:scale-110 transition-transform duration-300"
                />
              </div>
              <h3 className="text-lg font-black text-gray-900 dark:text-white text-center leading-tight mb-1 group-hover:text-yellow-500 transition-colors">
                {team.name}
              </h3>
              <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                {team.region}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
