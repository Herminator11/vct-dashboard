import { useState, useEffect } from "react";

export function usePlayerDetails(playerId: string | null) {
  const [playerData, setPlayerData] = useState<any>(null);
  const [isLoadingPlayer, setIsLoadingPlayer] = useState(false);

  useEffect(() => {
    if (!playerId) return;
    let isActive = true;
    const fetchPlayer = async () => {
      setIsLoadingPlayer(true);
      try {
        const res = await fetch(`http://localhost:3000/api/players/${playerId}`);
        const json = await res.json();
        console.log("[usePlayerDetails] fetched:", json);
        if (!isActive) return;

        if (json?.data?.segments && json.data.segments.length > 0) {
          setPlayerData(json.data.segments[0]);
        } else if (json?.segments && json.segments.length > 0) {
          setPlayerData(json.segments[0]);
        } else if (json?.data && !Array.isArray(json.data) && Object.keys(json.data).length > 0) {
          setPlayerData(json.data);
        } else {
          // fallback to entire object if shape unknown
          setPlayerData(json);
        }
      } catch (error) {
        if (isActive) console.error("Fehler bei Spieler-Details:", error);
      } finally {
        if (isActive) setIsLoadingPlayer(false);
      }
    };
    fetchPlayer();
    return () => { isActive = false; };
  }, [playerId]);

  return { playerData, isLoadingPlayer };
}
