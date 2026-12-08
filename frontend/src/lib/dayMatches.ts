import type { DayMatch, MatchTeam, Region } from "../types";
import { resolveLogo } from "../utils/teamLogo";
import { resolveTeam, type TeamIndex } from "./teamIndex";
import { isVctEvent, regionFromEventTitle } from "./vct";

export const REGION_ORDER: Region[] = ["Americas", "EMEA", "Pacific", "China", "International"];

const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

// "https://www.vlr.gg/795645/..." (upcoming) oder "/794134/..." (results)
const matchId = (page: string): string | null =>
  page.match(/^(?:https:\/\/www\.vlr\.gg)?\/(\d{1,10})(?:\/|$)/)?.[1] ?? null;

// Scraper: "YYYY-MM-DD HH:MM:SS" in UTC oder ""
export const parseUtcTimestamp = (value: unknown): Date | null => {
  const raw = text(value);
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(raw)) return null;
  const date = new Date(`${raw.replace(" ", "T")}Z`);
  return isNaN(date.getTime()) ? null : date;
};

const score = (value: unknown): string | null => {
  const raw = text(value);
  return /^\d+$/.test(raw) ? raw : null;
};

export function toTeam(rawName: unknown, index: TeamIndex, region: Region | null): MatchTeam {
  const name = text(rawName) || "TBD";
  const team = name === "TBD" ? null : resolveTeam(index, name, region);
  return { name, id: team?.id ?? null, logo: resolveLogo(team, name) };
}

/** Ein Eintrag aus /v2/match (upcoming_extended oder results); null bei Nicht-VCT oder unbekannter Region */
export function toDayMatch(raw: unknown, source: "upcoming" | "results", index: TeamIndex): DayMatch | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const event = text(item.match_event) || text(item.tournament_name);
  if (!isVctEvent(event)) return null;
  const region = regionFromEventTitle(event);
  if (!region) return null;
  const id = matchId(text(item.match_page));
  if (!id) return null;

  const status: DayMatch["status"] =
    source === "results" ? "completed" : /^live$/i.test(text(item.time_until_match)) ? "live" : "upcoming";
  const hasScore = status !== "upcoming";
  return {
    id,
    team1: toTeam(item.team1, index, region),
    team2: toTeam(item.team2, index, region),
    score1: hasScore ? score(item.score1) : null,
    score2: hasScore ? score(item.score2) : null,
    status,
    startsAt: parseUtcTimestamp(item.unix_timestamp)?.toISOString() ?? null,
    event,
    series: text(item.match_series).replace(/\s+/g, " "),
    region,
  };
}

/**
 * Start in [from, to). Laufende Matches gehören immer zum Bereich, der "jetzt" enthält (Heute),
 * auch wenn sie am Vortag begonnen haben oder keine Startzeit haben; sonst zählt nur startsAt.
 */
export function inRange(m: DayMatch, from: Date, to: Date, now: Date = new Date()): boolean {
  const containsNow = now.getTime() >= from.getTime() && now.getTime() < to.getTime();
  if (m.status === "live" && containsNow) return true;
  if (!m.startsAt) return false;
  const start = Date.parse(m.startsAt);
  return start >= from.getTime() && start < to.getTime();
}

/** Live zuerst, dann nach Startzeit; ohne Startzeit ans Ende */
export function compareMatches(a: DayMatch, b: DayMatch): number {
  const live = Number(b.status === "live") - Number(a.status === "live");
  if (live !== 0) return live;
  const ta = a.startsAt ? Date.parse(a.startsAt) : Infinity;
  const tb = b.startsAt ? Date.parse(b.startsAt) : Infinity;
  if (ta !== tb) return ta < tb ? -1 : 1;
  return a.id.localeCompare(b.id);
}

export function groupByRegion(matches: DayMatch[]): { region: Region; matches: DayMatch[] }[] {
  return REGION_ORDER.map((region) => ({
    region,
    matches: matches.filter((m) => m.region === region).sort(compareMatches),
  })).filter((group) => group.matches.length > 0);
}

export type Day = "yesterday" | "today" | "tomorrow";
const DAY_OFFSET: Record<Day, number> = { yesterday: -1, today: 0, tomorrow: 1 };

/** Beginn des gewählten lokalen Kalendertags und Beginn des Folgetags (lokale Zeitzone, DST-fest) */
export function dayRange(day: Day, now: Date): { from: Date; to: Date } {
  const date = now.getDate() + DAY_OFFSET[day];
  return {
    from: new Date(now.getFullYear(), now.getMonth(), date),
    to: new Date(now.getFullYear(), now.getMonth(), date + 1),
  };
}

/** Lokales Datum als "YYYY-MM-DD" */
export const localDateKey = (now: Date): string =>
  [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");

export const msUntilNextLocalMidnight = (now: Date): number =>
  dayRange("tomorrow", now).from.getTime() - now.getTime();
