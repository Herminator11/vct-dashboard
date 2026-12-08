import { useEffect, useState } from "react";
import { MIN_QUERY_LENGTH } from "../lib/teamsQuery";
import { useTeams } from "./useTeams";

/** Entprellt einen Wert, damit nicht jeder Tastendruck eine Anfrage auslöst. */
export function useDebounced<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/** Teamsuche der Kopfzeile über das Teamverzeichnis (Partner und offene Teams). */
export function useSearch(initialQuery: string = "") {
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const trimmed = searchQuery.trim();
  const debounced = useDebounced(trimmed);
  const active = debounced.length >= MIN_QUERY_LENGTH;
  const { teams, isLoading, isError, refetch } = useTeams({ q: active ? debounced : "" });
  // Ohne Suchbegriff liefert die API die ganze Liste; die Kopfzeile zeigt dann nichts
  return {
    searchQuery,
    setSearchQuery,
    active,
    teams: active ? teams : [],
    // Solange der entprellte Begriff dem Eingabewert hinterherhinkt, gilt das als Laden
    isLoadingSearch: trimmed.length >= MIN_QUERY_LENGTH && (debounced !== trimmed || isLoading),
    isError: active && isError,
    refetch,
  };
}
