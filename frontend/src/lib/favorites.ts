import type { DirectoryTeam } from "../types";

export interface StoredFavorite { teamId: string; teamName: string }

// Verzeichnisteam, sonst Fallback aus dem beim Favorisieren gespeicherten Namen,
// damit ein Favorit nicht verschwindet, wenn das Verzeichnis das Team verliert
export function buildFavoriteTeams(favorites: StoredFavorite[], directory: DirectoryTeam[]): DirectoryTeam[] {
  const byId = new Map(directory.map((team) => [team.id, team]));
  return favorites.map(
    (favorite) =>
      byId.get(favorite.teamId) ?? {
        id: favorite.teamId,
        name: favorite.teamName || `Team ${favorite.teamId}`,
        logo: null,
        region: "International",
        isPartner: false,
      },
  );
}
