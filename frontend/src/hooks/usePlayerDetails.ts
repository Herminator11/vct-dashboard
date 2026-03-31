import { useState, useEffect } from "react";

export function usePlayerDetails(playerId: string | null, currentView: string) {
  const [playerData, setPlayerData] = useState<any>(null);
  const [isLoadingPlayer, setIsLoadingPlayer] = useState(false);

  useEffect(() => {
    if (currentView !== "player-detail" || !playerId) return;
    let isActive = true;
    const fetchPlayer = async () => {
      setIsLoadingPlayer(true);
      try {
        const res = await fetch(`http://localhost:3000/api/players/${playerId}`);
        const json = await res.json();
        if (!isActive) return;
        setPlayerData(json.data || json);
      } catch (error) {
        if (isActive) console.error("Fehler bei Spieler-Details:", error);
      } finally {
        if (isActive) setIsLoadingPlayer(false);
      }
    };
    fetchPlayer();
    return () => { isActive = false; };
  }, [playerId, currentView]);

  return { playerData, isLoadingPlayer };
}