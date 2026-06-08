"use client";

import { useFavoriteTeam } from "../../../hooks/useFavoriteTeam";

export function FavoriteButton({ teamId }: { teamId: string }) {
  // Dein vorhandener Hook erledigt hier die ganze Arbeit!
  const { isFavorite, toggleFavorite } = useFavoriteTeam(teamId);

  return (
    <button
      onClick={() => toggleFavorite.mutate()}
      disabled={toggleFavorite.isPending}
      className={`p-2 rounded-full transition-all duration-300 ${
        isFavorite
          ? "bg-yellow-100 text-yellow-500 dark:bg-yellow-900/30 dark:text-yellow-400 scale-110 shadow-sm"
          : "bg-gray-100 text-gray-400 hover:text-yellow-500 dark:bg-gray-800 dark:hover:text-yellow-400"
      } ${toggleFavorite.isPending ? "opacity-50 cursor-wait" : ""}`}
      title={isFavorite ? "Aus Favoriten entfernen" : "Als Favorit markieren"}
    >
      <svg
        className="w-8 h-8"
        fill={isFavorite ? "currentColor" : "none"}
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={isFavorite ? 0 : 2}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
      </svg>
    </button>
  );
}