import type { DirectoryTeam, Region } from "../types";
import { VCT_TEAMS, type VctTeam } from "../constants/teams";
import { normalizeTeamName } from "../utils/findTeam";
import { prisma } from "./prisma";
import { PYTHON_API_URL, isValidId } from "./upstream";
import { isVctEvent, normalizeLogo, regionFromEventTitle } from "./vct";

export interface EventTeam { id: string; name: string; logo: string | null }

const PARTNERS = new Map(VCT_TEAMS.map((team) => [team.id, team]));
const MAX_AGE_MS = 6 * 60 * 60 * 1000;
const EVENT_PAUSE_MS = 1000;
const FAILURE_COOLDOWN_MS = 60 * 1000;

// Rein: ergänzt das Verzeichnis um die Teams eines Events, ohne die Eingabe zu verändern
export function mergeEventTeams(
  existing: Map<string, DirectoryTeam>,
  eventRegion: Region,
  teams: EventTeam[],
): Map<string, DirectoryTeam> {
  const merged = new Map(existing);
  for (const team of teams) {
    if (!isValidId(team.id) || !team.name) continue;
    const previous = merged.get(team.id);
    const logo = normalizeLogo(team.logo) ?? previous?.logo ?? null;
    const partner = PARTNERS.get(team.id);
    // Partner: Name und Region stammen immer aus VCT_TEAMS, vlr liefert nur das Logo
    if (partner) {
      merged.set(team.id, { ...partnerRow(partner), logo });
      continue;
    }
    // International sagt nichts über die Heimatregion; eine regionale Zuordnung gewinnt
    const region =
      previous && previous.region !== "International" ? previous.region : eventRegion;
    merged.set(team.id, { id: team.id, name: team.name, logo, region, isPartner: false });
  }
  return merged;
}

function partnerRow(team: VctTeam): DirectoryTeam {
  return { id: team.id, name: team.name, logo: null, region: team.region as Region, isPartner: true };
}

// Legt fehlende Partnerzeilen an, ohne vorhandene Zeilen anzufassen (nur INSERT)
export async function seedPartners(): Promise<void> {
  const existing = new Set(
    (await prisma.team.findMany({ where: { id: { in: [...PARTNERS.keys()] } }, select: { id: true } })).map(
      (row) => row.id,
    ),
  );
  const missing = VCT_TEAMS.filter((team) => !existing.has(team.id)).map((team) => ({
    ...partnerRow(team),
    normalizedName: normalizeTeamName(team.name),
  }));
  if (missing.length === 0) return;
  try {
    await prisma.team.createMany({ data: missing });
  } catch (error) {
    // Paralleler Seed oder Refresh war schneller: die Zeilen existieren bereits
    if ((error as { code?: string }).code !== "P2002") throw error;
  }
}

interface UpstreamEvent { id?: string; title?: string }

async function fetchSegments<T>(path: string): Promise<T[]> {
  const response = await fetch(`${PYTHON_API_URL}${path}`, { cache: "no-store" });
  if (!response.ok) throw new Error(`${path} -> HTTP ${response.status}`);
  const body = await response.json();
  const segments = body?.data?.segments;
  if (!Array.isArray(segments)) throw new Error(`${path} -> unerwartetes Format`);
  return segments as T[];
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function upsertTeams(teams: Iterable<DirectoryTeam>): Promise<void> {
  const ops = [...teams].map((team) =>
    prisma.team.upsert({
      where: { id: team.id },
      create: { ...team, normalizedName: normalizeTeamName(team.name) },
      update: {
        name: team.name,
        normalizedName: normalizeTeamName(team.name),
        region: team.region,
        isPartner: team.isPartner,
        // Ein bekanntes Logo nie durch null ersetzen
        ...(team.logo ? { logo: team.logo } : {}),
      },
    }),
  );
  await prisma.$transaction(ops);
}

// Lädt alle VCT-Events (upcoming + completed Seite 1) und spiegelt ihre Teams in SQLite.
// Ein einzelnes fehlerhaftes Event wird übersprungen. Fehlen die Eventlisten oder scheitern alle
// Events, wird nichts geschrieben; geschrieben wird nur am Ende in einer einzigen Transaktion.
export async function refreshTeamDirectory(): Promise<void> {
  const [upcoming, completed] = await Promise.all([
    fetchSegments<UpstreamEvent>("/v2/events?q=upcoming"),
    fetchSegments<UpstreamEvent>("/v2/events?q=completed&page=1"),
  ]);
  const seen = new Set<string>();
  const events: { id: string; region: Region }[] = [];
  for (const event of [...upcoming, ...completed]) {
    if (!event.id || !event.title || !isValidId(event.id) || seen.has(event.id)) continue;
    if (!isVctEvent(event.title)) continue;
    const region = regionFromEventTitle(event.title);
    if (!region) continue;
    seen.add(event.id);
    events.push({ id: event.id, region });
  }

  // Bestehende Logos/Regionen als Ausgangspunkt, damit die Merge-Regeln über Läufe hinweg gelten.
  // Partnerteams kommen immer dazu (auch ohne Event), Name/Region aus VCT_TEAMS, Logo aus der DB.
  let directory = new Map((await getDirectory()).map((team) => [team.id, team]));
  for (const team of VCT_TEAMS) {
    directory.set(team.id, { ...partnerRow(team), logo: directory.get(team.id)?.logo ?? null });
  }
  let failed = 0;
  for (const [index, event] of events.entries()) {
    if (index > 0) await sleep(EVENT_PAUSE_MS);
    try {
      const teams = await fetchSegments<EventTeam>(`/v2/events/teams?event_id=${event.id}`);
      directory = mergeEventTeams(directory, event.region, teams);
    } catch (error) {
      console.warn(`[teamDirectory] Event ${event.id} übersprungen:`, error);
      // Scheitern alle, ist der Lauf fehlgeschlagen und nichts wird geschrieben
      if (++failed === events.length) throw error;
    }
  }
  await upsertTeams(directory.values());
}

// Auf globalThis, damit Dev-HMR-Kopien des Moduls denselben Zustand teilen
const state = globalThis as unknown as {
  teamDirectoryRefresh?: Promise<void> | null;
  teamDirectoryFailedAt?: number;
  teamDirectorySucceededAt?: number;
};

// Startet höchstens einen Lauf gleichzeitig und wartet nicht auf ihn
export function ensureFreshDirectory(): void {
  if (state.teamDirectoryRefresh) return;
  // Nach einem Fehler (z. B. Scraper down) nicht bei jedem Request erneut versuchen
  if (state.teamDirectoryFailedAt && Date.now() - state.teamDirectoryFailedAt < FAILURE_COOLDOWN_MS) return;
  // Eigener Zeitstempel: ein Lauf, der nur Partner findet, hinterlässt keine Nicht-Partner-Zeile
  if (state.teamDirectorySucceededAt && Date.now() - state.teamDirectorySucceededAt < MAX_AGE_MS) return;
  state.teamDirectoryRefresh = (async () => {
    // Nur Nicht-Partner zählen: der Partner-Seed der Route setzt updatedAt, ohne dass ein Lauf stattfand
    const latest = await prisma.team.aggregate({ _max: { updatedAt: true }, where: { isPartner: false } });
    const updatedAt = latest._max.updatedAt;
    if (updatedAt && Date.now() - updatedAt.getTime() < MAX_AGE_MS) return;
    const started = Date.now();
    await refreshTeamDirectory();
    state.teamDirectorySucceededAt = Date.now();
    console.info(`[teamDirectory] Verzeichnis aktualisiert in ${Math.round((Date.now() - started) / 1000)} s`);
  })()
    .catch((error) => {
      state.teamDirectoryFailedAt = Date.now();
      console.error("[teamDirectory] Aktualisierung fehlgeschlagen:", error);
    })
    .finally(() => {
      state.teamDirectoryRefresh = null;
    });
}

// Für API-Routen: fehlende Partner sofort anlegen, damit schon die erste Antwort Teams
// verlinken kann; der volle Refresh läuft im Hintergrund und wird nie abgewartet
export async function prepareDirectory(): Promise<void> {
  await seedPartners();
  ensureFreshDirectory();
}

// Erst nach einem Refresh gibt es offene Teams; vorher kennt das Verzeichnis nur die Partner
export async function isDirectoryReady(): Promise<boolean> {
  return (await prisma.team.count({ where: { isPartner: false } })) > 0;
}

export async function getDirectory(): Promise<DirectoryTeam[]> {
  const rows = await prisma.team.findMany();
  return rows.map(toDirectoryTeam);
}

export function toDirectoryTeam(row: {
  id: string; name: string; logo: string | null; region: string; isPartner: boolean;
}): DirectoryTeam {
  return { id: row.id, name: row.name, logo: row.logo, region: row.region as Region, isPartner: row.isPartner };
}
