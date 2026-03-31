// src/types/index.ts
export type RegionFilter = "all" | "emea" | "americas" | "pacific" | "china";

export type View = "home" | "teams" | "events" | "team-detail" | "player-detail";

export interface TrackedEvent {
  id: string;
  name: string;
  region: string;
  gradient: string;
  logo: string;
}