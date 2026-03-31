import { useState, useEffect } from "react";
import { VCT_TEAMS } from "../constants/teams";

export interface SearchResult {
  type: "team" | "event";
  id: string;
  name: string;
  subtext: string;
  logo: string;
}

export function useSearch(initialQuery: string = "") {
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoadingSearch] = useState(false);

  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      setResults([]);
      return;
    }
    const trimmedQuery = searchQuery.trim().toLowerCase();
    const matchedTeams: SearchResult[] = VCT_TEAMS.filter(t => t.name.toLowerCase().includes(trimmedQuery) || t.tag.toLowerCase().includes(trimmedQuery)).map(t => ({
      type: "team", id: t.id, name: t.name, subtext: `VCT ${t.region}`, logo: t.name
    }));
    setResults(matchedTeams);
  }, [searchQuery]);

  return { searchQuery, setSearchQuery, results, isLoadingSearch };
}