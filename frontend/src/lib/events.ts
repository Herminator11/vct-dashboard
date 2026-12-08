import type { MatchTeam, Region } from "../types";
import { toTeam } from "./dayMatches";
import type { TeamIndex } from "./teamIndex";
import { isVctEvent, normalizeLogo, regionFromEventTitle } from "./vct";

export type EventStatus = "läuft" | "kommt" | "beendet";

export interface VctEvent {
  id: string;
  name: string;
  region: Region;
  status: EventStatus;
  dates: string;
  logo: string | null;
}

const REGIONS: Region[] = ["Americas", "EMEA", "Pacific", "China", "International"];
export const isRegion = (value: unknown): value is Region => REGIONS.includes(value as Region);

const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

// vlr.gg: "ongoing" | "upcoming" | "completed"
export function statusLabel(status: string): EventStatus | null {
  switch (status.trim().toLowerCase()) {
    case "ongoing": return "läuft";
    case "upcoming": return "kommt";
    case "completed": return "beendet";
    default: return null;
  }
}

/** Ein Eintrag aus /v2/events; null bei Nicht-VCT, unbekannter Region, unbekanntem Status oder ohne ID */
export function toEvent(raw: unknown): VctEvent | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const name = text(item.title);
  if (!isVctEvent(name)) return null;
  const region = regionFromEventTitle(name);
  const status = statusLabel(text(item.status));
  const id = text(item.id) || text(item.url_path).match(/\/event\/(\d{1,10})(?:\/|$)/)?.[1] || "";
  if (!region || !status || !/^\d{1,10}$/.test(id)) return null;
  return { id, name, region, status, dates: text(item.dates), logo: normalizeLogo(text(item.thumb)) };
}

const STATUS_ORDER: Record<EventStatus, number> = { läuft: 0, kommt: 1, beendet: 2 };

/** Laufende zuerst, dann kommende, dann beendete; sonst Reihenfolge des Scrapers */
export const sortEvents = (events: VctEvent[]): VctEvent[] =>
  events
    .map((event, i) => ({ event, i }))
    .sort((a, b) => STATUS_ORDER[a.event.status] - STATUS_ORDER[b.event.status] || a.i - b.i)
    .map(({ event }) => event);

/** Ergänzt jedes Team der Event-Matches um id und Logo aus dem Teamverzeichnis */
export function enrichEventMatches(
  segments: unknown[],
  index: TeamIndex,
  region: Region | null,
): (Record<string, unknown> & { team1: MatchTeam; team2: MatchTeam })[] {
  return segments
    .filter((item): item is Record<string, unknown> => !!item && typeof item === "object")
    .map((item) => {
      const side = (value: unknown): MatchTeam => {
        const team = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
        const { name, id, logo } = toTeam(team.name, index, region);
        return { ...team, name, id, logo };
      };
      return { ...item, team1: side(item.team1), team2: side(item.team2) };
    });
}
