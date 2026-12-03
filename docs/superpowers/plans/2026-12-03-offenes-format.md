# Offenes VCT-Format, Etappe 1 (Spieltag + Teams): Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Die Seite zeigt alle VCT-2027-Matches eines Tages (auch offene Teams) nach Region, mit Logos, Rostern und Favoriten für jedes Team.

**Architecture:** Matches kommen live vom lokalen Scraper (`vlrggapi`, mit Cache). Teams (ID, Name, Logo, Region) werden aus den Teilnehmerlisten der VCT-2027-Events in SQLite gespiegelt und dienen zur Suche, zur Zuordnung Name → Team und für Favoriten. Reine Logik (Region, Zuordnung, Tagesfilter) liegt in kleinen, getesteten TS-Modulen.

**Tech Stack:** Python/FastAPI + selectolax + pytest (Scraper); Next.js 16, React 18, TanStack Query, Prisma + SQLite, Tailwind/shadcn (Frontend); neu: Vitest für Frontend-Logik.

**Spec:** `docs/superpowers/specs/2026-12-03-offenes-format-design.md`

## Global Constraints

- Branch: neuer Branch `feature/offenes-format` von `design-overhaul/2026-12-03`.
- UI-Regeln aus `docs/design-review.md` gelten (Kontrast ≥ 4,5:1, sichtbarer Fokus, echte Links, deutsche Texte, Zustände über `components/States.tsx`).
- Region-Werte exakt: `"Americas" | "EMEA" | "Pacific" | "China" | "International"`.
- Ein Event zählt als VCT, wenn sein Titel mit `VCT 20` beginnt und nicht `Game Changers` enthält.
- Teamverzeichnis gilt nach 6 h als veraltet; Aktualisierung läuft im Hintergrund, nacheinander mit 1 s Pause pro Event.
- Tagesansicht blättert höchstens 5 Seiten je Quelle (upcoming / results).
- Startseite aktualisiert sich alle 60 s; `CACHE_TTL_RESULTS` im Scraper sinkt dafür von 3600 auf 300.
- Zuordnung Name → Team nur über exakte Treffer von `normalizeTeamName` (`src/utils/findTeam.ts`). Mehrdeutig = keine Zuordnung.
- vlr-Platzhalterlogos (`vlr.png`, `sil.png`) zählen als „kein Logo“. Logo-URLs mit `//` bekommen `https:`.
- Upstream-IDs immer mit `isValidId` (`src/lib/upstream.ts`) prüfen.

## Review Focus

1. **Zwei Teams gleichen Namens in einer Region** (z. B. „Team Nova“ zweimal im Qualifier): kein falscher Link, kein falsches Logo. Getestet in Task 3.
2. **Mitternacht und Zeitzone:** Ein Match um 23:30 Ortszeit gehört zu heute, um 00:30 zu morgen; Matches ohne Zeitstempel erscheinen nicht unter einem falschen Tag. Getestet in Task 6.
3. **Leeres Teamverzeichnis beim ersten Start:** Startseite und Teamseite funktionieren trotzdem (Namen ohne Link, Hinweis „Teamliste wird geladen“), keine Fehlerseite. Getestet in Task 4 und 6.
4. **Scraper nicht erreichbar oder eine Seite schlägt fehl:** Tagesansicht zeigt `ErrorState` mit „Erneut versuchen“, Verzeichnis behält den alten Stand. Getestet in Task 4 und 6.
5. **Favorit für ein Team, das nur in einem alten Event vorkam oder aus dem Verzeichnis verschwindet:** Favorit bleibt erhalten und wird mit gespeichertem Namen angezeigt. Getestet in Task 8.

---

## Dateistruktur

**Scraper (`vlrggapi/`)**
- Modify `api/scrapers/events.py`: `vlr_event_teams`, Event-ID in `vlr_events`.
- Modify `api/scrapers/matches.py`: Zeitstempel in `_parse_results_page`.
- Modify `routers/v2_router.py`, `routers/shared_handlers.py`, `api/scrapers/__init__.py`, `utils/constants.py`.
- Create `tests/test_events_scraper.py`, `tests/fixtures/event_teams.html`, `tests/fixtures/results_page.html`.

**Frontend (`frontend/`)**
- Create `src/lib/vct.ts`: Region aus Eventtitel, VCT-Erkennung, Logo-Normalisierung (rein, getestet).
- Create `src/lib/teamIndex.ts`: Zuordnung Name → Team (rein, getestet).
- Create `src/lib/teamDirectory.ts`: Verzeichnis-Aktualisierung (Prisma + Scraper).
- Create `src/lib/dayMatches.ts`: Rohdaten → `DayMatch`, Tagesfilter, Gruppierung (rein, getestet).
- Create `src/lib/session.ts`: `getUserId` (aus `favorite/route.ts` verschoben).
- Create Routes `src/app/api/teams/route.ts`, `src/app/api/matches/day/route.ts`, `src/app/api/favorites/route.ts`, `src/app/api/events/route.ts`.
- Modify `prisma/schema.prisma` (+ Migration), `src/components/TeamLogo.tsx`, `src/components/MatchCard.tsx`, `src/components/TeamGrid.tsx`, `src/app/page.tsx`, `src/hooks/useHomeMatches.ts`, `src/views/TeamsView.tsx`, `src/app/favorites/page.tsx`, `src/app/api/teams/[teamId]/favorite/route.ts`, `src/views/EventsView.tsx`, `src/hooks/useSearch.ts`, `src/types.ts`.
- Delete `src/views/HomeView.tsx` (ungenutzt), `src/constants/events.ts` (Task 9).
- Tests neben dem Code: `src/lib/*.test.ts`.

## Gemeinsame Typen (in `src/types.ts`)

```ts
export type Region = "Americas" | "EMEA" | "Pacific" | "China" | "International";

export interface DirectoryTeam { id: string; name: string; logo: string | null; region: Region; isPartner: boolean }

export interface MatchTeam { name: string; id: string | null; logo: string | null }

export interface DayMatch {
  id: string;              // vlr-Match-ID aus match_page
  team1: MatchTeam; team2: MatchTeam;
  score1: string | null; score2: string | null;
  status: "upcoming" | "live" | "completed";
  startsAt: string | null; // ISO-UTC
  event: string;           // "VCT 2027: Pacific Kickoff - Japan Qualifier"
  series: string;          // "Playoffs–Upper Quarterfinals"
  region: Region;
}
```

---

### Task 1: Scraper liefert Teams eines Events und Event-IDs

**Files:**
- Modify: `vlrggapi/api/scrapers/events.py`, `vlrggapi/api/scrapers/__init__.py`, `vlrggapi/routers/shared_handlers.py`, `vlrggapi/routers/v2_router.py`
- Test: `vlrggapi/tests/test_events_scraper.py`, Fixture `vlrggapi/tests/fixtures/event_teams.html`

**Interfaces:**
- Produces: `GET /v2/events/teams?event_id=<id>` → `{"status":"success","data":{"status":200,"segments":[{"id":"24745","name":"1 TRY","logo":null}, …]}}`
- Produces: jedes Element von `GET /v2/events` hat zusätzlich `"id": "<event-id>"`.

- [ ] **Step 1: Fixture anlegen.** Aus `https://www.vlr.gg/event/3175` den Block `.event-teams-container` mit drei `.wf-card.event-team` kopieren: eines mit echtem Logo (`//owcdn.net/img/…png`), eines mit `/img/vlr/tmp/vlr.png`, eines, dessen Name Leerzeichen/Zeilenumbrüche hat. Spieler-Links dürfen gekürzt werden.

- [ ] **Step 2: Failing tests schreiben** (Muster `FakeAsyncClient` aus `tests/test_team_scraper.py`, `monkeypatch` auf `api.scrapers.events.get_http_client`):

```python
async def test_event_teams_parses_id_name_logo(monkeypatch): ...
    # segments == [
    #   {"id": "<id1>", "name": "<Name1>", "logo": "https://owcdn.net/img/<…>.png"},
    #   {"id": "24745", "name": "1 TRY", "logo": None},
    #   {"id": "<id3>", "name": "<Name3 ohne Whitespace-Ränder>", "logo": None oder https-URL},
    # ]
async def test_event_teams_raises_for_upstream_404(monkeypatch): ...  # HTTPException 404
async def test_events_list_includes_event_id(monkeypatch): ...        # a.event-item href="/event/3175/…" -> "id": "3175"
```

- [ ] **Step 3: Tests laufen lassen.** `cd vlrggapi && pytest tests/test_events_scraper.py -v` → FAIL (`ImportError: vlr_event_teams`).

- [ ] **Step 4: Implementieren.** `async def vlr_event_teams(event_id: str) -> dict` in `events.py`, gleiche Struktur wie `vlr_event_matches` (Cache-Key `("event_teams", event_id)`, TTL `CACHE_TTL_EVENTS`). Team-ID über `parse_href_id_slug` aus `a.event-team-name`, Logo aus `img.event-team-players-mask-team` via `normalize_image_url`; Platzhalter → `None`. In `_parse_event_cards` `"id"` über `parse_href_id_slug(href)` ergänzen. Handler `get_event_teams_data` und Route `/v2/events/teams` mit `validate_id_param(event_id, "event_id")` analog zu `/v2/events/matches`.

- [ ] **Step 5: Tests laufen lassen.** `pytest -q` → alle grün.

- [ ] **Step 6: Commit.** `git commit -m "Scrape participating teams of an event"`

### Task 2: Ergebnisse mit Zeitstempel, Zeitzone verifiziert

**Files:**
- Modify: `vlrggapi/api/scrapers/matches.py` (`_parse_results_page`), `vlrggapi/utils/constants.py`
- Test: `vlrggapi/tests/test_matches_scraper.py`, Fixture `vlrggapi/tests/fixtures/results_page.html`

**Interfaces:**
- Produces: jedes Element von `/v2/match?q=results` hat `"unix_timestamp": "YYYY-MM-DD HH:MM:SS"` (UTC) oder `""`, außerdem `"match_event"` und `"match_series"` mit denselben Bedeutungen wie bei `upcoming_extended`.

- [ ] **Step 1: Zeitzone prüfen (kein Code).** Drei Matches von `https://www.vlr.gg/matches/results` mit ihrer Detailseite vergleichen (dort `.moment-tz-convert[data-utc-ts]`). Prüfen, ob `combine_date_and_time` (US-Eastern) dieselbe UTC-Zeit ergibt. Ergebnis als Kommentar über `combine_date_and_time` festhalten. Weicht es ab: die Zeitzone dort korrigieren und einen Test in `tests/test_utilities.py` ergänzen.

- [ ] **Step 2: Fixture anlegen.** Eine Ergebnisseite mit einem Datums-Label (`.wf-label.mod-large`) und zwei `a.wf-module-item`, eines davon VCT 2027.

- [ ] **Step 3: Failing test.** `test_results_page_includes_timestamp_event_and_series`: `_parse_results_page(HTMLParser(fixture), 1)[0]` hat `unix_timestamp == "<erwartete UTC-Zeit aus Step 1>"`, `match_event == "VCT 2027: …"`, `match_series == "Playoffs–…"`; die bisherigen Felder (`team1`, `score1`, `tournament_name`, `round_info`) bleiben unverändert.

- [ ] **Step 4: Implementieren.** Beim Durchlauf das letzte Datums-Label merken (wie `_parse_upcoming_page`) und `parse_match_timestamp(item, date_str)` aufrufen; `match_event`/`match_series` wie in `_parse_single_match` lesen. `CACHE_TTL_RESULTS = 300`.

- [ ] **Step 5: Tests.** `pytest -q` → grün.

- [ ] **Step 6: Commit.** `git commit -m "Add timestamp and event to match results"`

### Task 3: Vitest, VCT-Regeln und Team-Zuordnung

**Files:**
- Modify: `frontend/package.json` (devDependency `vitest`, Script `"test": "vitest run"`)
- Create: `frontend/src/lib/vct.ts`, `frontend/src/lib/teamIndex.ts`, Tests `frontend/src/lib/vct.test.ts`, `frontend/src/lib/teamIndex.test.ts`
- Modify: `frontend/src/types.ts` (gemeinsame Typen oben)

**Interfaces:**
- Produces: `isVctEvent(title: string): boolean`
- Produces: `regionFromEventTitle(title: string): Region | null`
- Produces: `normalizeLogo(url: string | null | undefined): string | null`
- Produces: `buildTeamIndex(teams: DirectoryTeam[]): TeamIndex` und `resolveTeam(index: TeamIndex, name: string, region: Region | null): DirectoryTeam | null`
- Consumes: `normalizeTeamName` aus `src/utils/findTeam.ts`; `VCT_TEAMS` (Aliasse) aus `src/constants/teams.ts`.

- [ ] **Step 1: Vitest installieren.** `cd frontend && npm i -D vitest` und Script ergänzen. Läuft ohne Tests: `npm test` → „No test files found“.

- [ ] **Step 2: Failing tests.**

```ts
// vct.test.ts
expect(isVctEvent("VCT 2027: EMEA Kickoff - Europe Open Qualifier")).toBe(true);
expect(isVctEvent("VCT 2027: Game Changers EMEA")).toBe(false);
expect(isVctEvent("Challengers League 2027")).toBe(false);
expect(regionFromEventTitle("VCT 2027: Pacific Kickoff - Japan Qualifier")).toBe("Pacific");
expect(regionFromEventTitle("VCT 2027: Americas Cup 1")).toBe("Americas");
expect(regionFromEventTitle("VCT 2027: China Kickoff")).toBe("China");
expect(regionFromEventTitle("VCT 2027: Masters Santiago")).toBe("International");
expect(regionFromEventTitle("VCT 2027: Champions")).toBe("International");
expect(regionFromEventTitle("VCT 2027: Something")).toBeNull();
expect(normalizeLogo("//owcdn.net/img/a.png")).toBe("https://owcdn.net/img/a.png");
expect(normalizeLogo("/img/vlr/tmp/vlr.png")).toBeNull();
expect(normalizeLogo("")).toBeNull();

// teamIndex.test.ts
// resolveTeam(idx, "KRU", "Americas") -> KRÜ (Akzent ignoriert)
// resolveTeam(idx, "Cloud 9", "Americas") -> Cloud9 (Alias aus VCT_TEAMS)
// zwei Teams "Team Nova" in EMEA -> resolveTeam(idx, "Team Nova", "EMEA") === null      (Review Focus 1)
// "Team Nova" einmal in EMEA, einmal in Pacific -> mit Region eindeutig, mit null === null
// resolveTeam(idx, "Nova", "EMEA") === null (kein Teilstring-Treffer)
```

- [ ] **Step 3: Tests laufen lassen.** `npm test` → FAIL (Module fehlen).

- [ ] **Step 4: Implementieren.** `TeamIndex` = `Map<string, DirectoryTeam[]>` über `normalizeTeamName` von Name und (für Partner) Tag + Aliassen aus `VCT_TEAMS`. `resolveTeam` filtert die Kandidaten nach Region (wenn gegeben) und gibt nur bei genau einem Kandidaten etwas zurück.

- [ ] **Step 5: Tests.** `npm test` → grün.

- [ ] **Step 6: Commit.** `git commit -m "Add VCT event rules and exact team matching"`

### Task 4: Teamverzeichnis in SQLite + `GET /api/teams`

**Files:**
- Modify: `frontend/prisma/schema.prisma` (+ Migration via `npx prisma migrate dev --name team_directory`)
- Create: `frontend/src/lib/teamDirectory.ts`, `frontend/src/lib/teamDirectory.test.ts`, `frontend/src/app/api/teams/route.ts`

**Interfaces:**
- Consumes: Task 1 (`/v2/events`, `/v2/events/teams`), Task 3 (`isVctEvent`, `regionFromEventTitle`, `normalizeLogo`).
- Produces: Prisma-Modell

```prisma
model Team {
  id             String   @id          // vlr-Team-ID
  name           String
  normalizedName String
  logo           String?
  region         String               // Region-Wert
  isPartner      Boolean  @default(false)
  updatedAt      DateTime @updatedAt
  @@index([normalizedName])
  @@index([region])
}
```

- Produces: `mergeEventTeams(existing: Map<string, DirectoryTeam>, eventRegion: Region, teams: {id: string; name: string; logo: string | null}[]): Map<string, DirectoryTeam>` (rein); `refreshTeamDirectory(): Promise<void>`; `ensureFreshDirectory(): void` (startet höchstens einen Lauf gleichzeitig, wartet nicht); `getDirectory(): Promise<DirectoryTeam[]>`.
- Produces: `GET /api/teams?q=&region=&partner=1&page=1` → `{ teams: DirectoryTeam[], total: number, page: number, directoryReady: boolean }`, 50 pro Seite, Partner zuerst, dann alphabetisch.

- [ ] **Step 1: Failing tests für `mergeEventTeams`.**
  - neues Team bekommt Region des Events, `isPartner` true genau dann, wenn die ID in `VCT_TEAMS` steht;
  - ein Team, das schon eine regionale Region hat, behält sie, wenn es in einem `International`-Event auftaucht;
  - ein vorhandenes Logo wird nicht durch `null` überschrieben;
  - Partnerteams aus `VCT_TEAMS` behalten ihre Region aus `VCT_TEAMS`.

- [ ] **Step 2: `npm test`** → FAIL.

- [ ] **Step 3: Implementieren.** `refreshTeamDirectory`: `/v2/events` laden, `isVctEvent` filtern, Region per `regionFromEventTitle` (null → überspringen), je Event `/v2/events/teams` mit 1 s Pause, `mergeEventTeams`, dann in einer Transaktion upserten. Partnerteams aus `VCT_TEAMS` immer mit upserten (damit sie auch ohne Event existieren). Bei einem Fehler: loggen, abbrechen, nichts löschen (Review Focus 4). `ensureFreshDirectory`: `_max.updatedAt` älter als 6 h oder leer → Lauf starten.

- [ ] **Step 4: Route implementieren.** Ruft `ensureFreshDirectory()`, filtert per Prisma (`q` gegen `normalizedName` mit `contains` auf `normalizeTeamName(q)`, mindestens 2 Zeichen; `region` muss ein Region-Wert sein, sonst 400). `directoryReady` = es gibt mindestens ein Nicht-Partner-Team.

- [ ] **Step 5: Tests + Build.** `npm test` grün; `npm run build` ohne Fehler.

- [ ] **Step 6: Manuell prüfen.** Scraper starten, `npm run dev`, `curl 'http://127.0.0.1:3000/api/teams?region=EMEA'` → zuerst `directoryReady:false` mit Partnerteams; nach ein paar Minuten mehrere Hundert Teams.

- [ ] **Step 7: Commit.** `git commit -m "Mirror VCT 2027 team directory into SQLite"`

### Task 5: Logos mit Initialen-Ersatz

**Files:**
- Modify: `frontend/src/components/TeamLogo.tsx`, `frontend/src/utils/teamLogo.ts`
- Test: `frontend/src/utils/teamLogo.test.ts`

**Interfaces:**
- Produces: `resolveLogo(team: { name: string; logo: string | null } | null, rawName: string): string | null` (lokales Partnerlogo → `team.logo` → `null`)
- Produces: `initials(name: string): string`
- Produces: `<TeamLogo src={string | null | undefined} name={string} size? className? />`. Ohne `src` oder bei Ladefehler: Kachel mit `initials(name)` statt `/valorant.png`. Bei `name === "TBD"` bleibt `/valorant.png`.

- [ ] **Step 1: Failing tests.** `initials("Rvani Tyz") === "RT"`, `initials("1 TRY") === "1T"`, `initials("LOUD") === "LO"`, `initials("") === "?"`; `resolveLogo` liefert für ein Partnerteam `/logos/teams/<tag>.png`, für ein offenes Team mit Logo dessen URL, sonst `null`.
- [ ] **Step 2: `npm test`** → FAIL.
- [ ] **Step 3: Implementieren.** `TeamLogo` behält Größen und dunkle Fläche; Initialen in heller Schrift auf `bg-logo` (Kontrast ≥ 4,5:1 prüfen). `alt=""` bleibt, da der Name daneben steht. Alle bestehenden Aufrufer (`MatchCard`, `TeamGrid`, `EventsView`, `TeamDetailView`, `SearchBar`) übergeben `name`.
- [ ] **Step 4: `npm test` und `npm run build`** → grün.
- [ ] **Step 5: Commit.** `git commit -m "Show team initials when no logo exists"`

### Task 6: Spieltag-API und Startseite

**Files:**
- Create: `frontend/src/lib/dayMatches.ts`, `frontend/src/lib/dayMatches.test.ts`, `frontend/src/app/api/matches/day/route.ts`
- Modify: `frontend/src/hooks/useHomeMatches.ts`, `frontend/src/app/page.tsx`, `frontend/src/components/MatchCard.tsx`
- Delete: `frontend/src/views/HomeView.tsx`, `frontend/src/app/api/matches/upcoming/route.ts`, `frontend/src/app/api/matches/results/route.ts` (wenn sonst ungenutzt; vorher mit `grep -rn "matches/upcoming\|matches/results" src` prüfen)

**Interfaces:**
- Consumes: Task 2 (Felder der Ergebnisse), Task 3 (`isVctEvent`, `regionFromEventTitle`, `resolveTeam`), Task 4 (`getDirectory`, `ensureFreshDirectory`), Task 5 (`resolveLogo`).
- Produces: `toDayMatch(raw: unknown, source: "upcoming" | "results", index: TeamIndex): DayMatch | null` (null bei Nicht-VCT oder unbekannter Region)
- Produces: `inRange(m: DayMatch, from: Date, to: Date): boolean` (Matches ohne `startsAt` nur dann, wenn `status === "live"`)
- Produces: `groupByRegion(matches: DayMatch[]): { region: Region; matches: DayMatch[] }[]` (Reihenfolge Americas, EMEA, Pacific, China, International; innerhalb nach `startsAt`, live zuerst)
- Produces: `GET /api/matches/day?from=<ISO>&to=<ISO>` → `{ matches: DayMatch[], directoryReady: boolean }`. `from`/`to` müssen gültige Daten sein, Spanne ≤ 48 h, sonst 400.
- Produces: `useDayMatches(day: "yesterday" | "today" | "tomorrow")` → `{ groups, favorites: DayMatch[], isLoading, isError, refetch, directoryReady }`, `refetchInterval: 60_000`.

- [ ] **Step 1: Failing tests für `dayMatches.ts`.**
  - upcoming-Rohdatensatz (`team1`, `time_until_match: "LIVE"`, `match_event`, `match_series`, `unix_timestamp`, `match_page: "https://www.vlr.gg/795645/…"`) → `status: "live"`, `id: "795645"`, `region: "Pacific"`;
  - results-Rohdatensatz → `status: "completed"`, Scores gesetzt;
  - `"VCT 2027: Game Changers …"` → `null`;
  - Team-ID und Logo gesetzt, wenn `resolveTeam` eindeutig, sonst `id: null` (Review Focus 1);
  - `inRange`: Bereich lokaler Tag 3.12. in Europe/Berlin (`from = 2026-12-02T23:00Z`, `to = 2026-12-03T23:00Z`): Start `2026-12-03T22:30Z` drin, `2026-12-03T23:30Z` nicht, `startsAt: null` + upcoming nicht, `startsAt: null` + live drin (Review Focus 2);
  - `groupByRegion` liefert leere Regionen nicht und hält die Reihenfolge.
- [ ] **Step 2: `npm test`** → FAIL.
- [ ] **Step 3: `dayMatches.ts` implementieren** → `npm test` grün.
- [ ] **Step 4: Route implementieren.** Je Quelle Seite für Seite (`from_page=p&to_page=p`, p = 1..5) laden, bis eine Seite keinen Eintrag mehr hat, der im Bereich liegen kann (upcoming: erster `startsAt` > `to`; results: letzter `startsAt` < `from`). Doppelte IDs entfernen (Ergebnis gewinnt). Bei Upstream-Fehler 502 mit `{ error }`. Die Route ruft `ensureFreshDirectory()`.
- [ ] **Step 5: Hook und Seite.** `from`/`to` = Beginn des gewählten lokalen Kalendertags und +1 Tag (Browser-Zeitzone). Aufbau von `app/page.tsx`:
  - Tagesumschalter Gestern / Heute / Morgen (`components/ui/tabs`), Standard Heute;
  - Abschnitt „Deine Teams“ nur für Angemeldete mit Favoriten (IDs aus Task 8; bis Task 8 fertig ist, leer lassen);
  - je Region ein `<details open>` mit `<summary>` „EMEA · 42 Matches · 3 live“, darin `MatchList`;
  - Hinweis „Teamliste wird geladen, Logos und Links folgen“, wenn `directoryReady` false (Review Focus 3);
  - `ErrorState` mit `refetch` bei Fehler (Review Focus 4), `EmptyState` „An diesem Tag spielt niemand.“
- [ ] **Step 6: `MatchCard` anpassen.** Nimmt `DayMatch`-Daten (Adapter in `useHomeMatches`/`useMatches` oder `MatchProps` erweitern um `team1Id`, `team2Id`, `event`, `series`). Link über `team1Id`/`team2Id` statt `findTeam(name)`. Unter der Zeile: lokale Uhrzeit (`formatUtcTimestamp`), `series` und `event`.
- [ ] **Step 7: Prüfen.** `npm test`, `npm run build`; im Browser: Anzahl der heutigen Matches einer Region und drei Uhrzeiten/Ergebnisse stichprobenartig mit `vlr.gg/matches` vergleichen; Gestern/Morgen umschalten; Scraper stoppen → Fehlerzustand mit Retry.
- [ ] **Step 8: Commit.** `git commit -m "Show all VCT matches of a day grouped by region"`

### Task 7: Teamliste mit Suche und offenen Teams

**Files:**
- Modify: `frontend/src/views/TeamsView.tsx`, `frontend/src/components/TeamGrid.tsx`, `frontend/src/hooks/useSearch.ts`
- Create: `frontend/src/hooks/useTeams.ts`

**Interfaces:**
- Consumes: Task 4 (`GET /api/teams`), Task 5 (`TeamLogo`).
- Produces: `useTeams({ q, region, partner })` mit `useInfiniteQuery` → `{ teams, total, fetchNextPage, hasNextPage, isLoading, isError, refetch, directoryReady }`.
- Produces: `TeamGrid` nimmt `DirectoryTeam[]` und optional `renderAction?: (team: DirectoryTeam) => React.ReactNode` (für den Stern aus Task 8).

- [ ] **Step 1: Ansicht bauen.** Suchfeld (`components/ui/input`, Label „Team suchen“, Eingabe entprellt 250 ms), Regions-Tabs wie bisher, Umschalter „Nur Partner / Alle Teams“ (Standard: Alle), „Mehr laden“-Button statt Endlos-Scroll. Partnerteams mit kleinem Kennzeichen „Partner“.
- [ ] **Step 2: Header-Suche** (`useSearch`) nutzt `GET /api/teams?q=` statt `VCT_TEAMS`.
- [ ] **Step 3: Teamseite prüfen.** Für ein offenes Team ohne Logo (`/teams/24745`) zeigt `TeamDetailView` Initialen, Roster und Matches ohne Fehler; fehlende Felder blenden ihren Abschnitt aus.
- [ ] **Step 4: Prüfen.** `npm run build`; im Browser „1 TRY“ und „KRU“ suchen, Region wechseln, „Mehr laden“.
- [ ] **Step 5: Commit.** `git commit -m "Search and browse all VCT 2027 teams"`

### Task 8: Favoriten für alle Teams

**Files:**
- Create: `frontend/src/lib/session.ts`, `frontend/src/app/api/favorites/route.ts`, `frontend/src/hooks/useFavorites.ts`
- Modify: `frontend/prisma/schema.prisma` (Feld `teamName String @default("")` in `FavoriteTeam`, Migration `favorite_team_name`), `frontend/src/app/api/teams/[teamId]/favorite/route.ts`, `frontend/src/hooks/useFavoriteTeam.ts`, `frontend/src/app/favorites/page.tsx`, `frontend/src/views/TeamsView.tsx`, `frontend/src/app/page.tsx`

**Interfaces:**
- Produces: `getUserId(request: Request): Promise<string | null>` in `src/lib/session.ts` (Code aus `favorite/route.ts` verschoben).
- Produces: `GET /api/favorites` → `{ teams: DirectoryTeam[] }` (401 ohne gültigen Token). Teams aus dem Verzeichnis; fehlt eines dort, kommt `{ id, name: teamName, logo: null, region: "International", isPartner: false }` (Review Focus 5).
- Produces: `useFavorites()` → `{ ids: Set<string>, teams, isLoggedIn, toggle(id: string): Promise<void>, isLoading, isError, refetch }`; teilt den Cache-Key `["favorites"]` mit `useFavoriteTeam`.

- [ ] **Step 1: POST-Route ändern.** `isValidId(teamId)` und Team existiert in Prisma-`Team` oder `VCT_TEAMS`, sonst 400. Beim Anlegen `teamName` speichern.
- [ ] **Step 2: `GET /api/favorites` und `useFavorites`** implementieren; `useFavoriteTeam` invalidiert `["favorites"]` nach dem Umschalten.
- [ ] **Step 3: Oberflächen.** Favoritenseite nutzt `useFavorites` (eine Anfrage statt eine pro Team). Stern-Button in `TeamGrid` über `renderAction` (`aria-pressed`, Label „<Team> als Favorit speichern/entfernen“; nicht angemeldet → `useAuthDialog()` öffnen). Startseite füllt „Deine Teams“ mit allen `DayMatch`, bei denen `team1.id` oder `team2.id` in `ids` liegt.
- [ ] **Step 4: Prüfen (Review Focus 5).** Offenes Team favorisieren, in SQLite seine `Team`-Zeile löschen (`npx prisma studio`) → Favoritenseite zeigt es weiter mit Namen. Partner- und offenes Team favorisieren → beide in „Deine Teams“, wenn sie heute spielen. `npm run build`.
- [ ] **Step 5: Commit.** `git commit -m "Allow favorites for every VCT team"`

### Task 9: Eventliste vom Scraper

**Files:**
- Create: `frontend/src/app/api/events/route.ts`, `frontend/src/hooks/useEvents.ts`
- Modify: `frontend/src/views/EventsView.tsx`, `frontend/src/components/EventCard.tsx`, `frontend/src/app/api/events/[eventId]/matches/route.ts`, `frontend/src/hooks/useMatches.ts`
- Delete: `frontend/src/constants/events.ts` (und Typ `TrackedEvent` in `src/types/index.ts`, wenn ungenutzt)

**Interfaces:**
- Consumes: Task 1 (`/v2/events` mit `id`), Task 3 (`isVctEvent`, `regionFromEventTitle`, `normalizeLogo`).
- Produces: `GET /api/events` → `{ events: { id, name, region: Region, status: string, dates: string, logo: string | null }[] }`, nur VCT-Events, laufende zuerst.

- [ ] **Step 1: Route und Hook** implementieren (Upstream `/v2/events`, bei Fehler 502).
- [ ] **Step 2: Event-Matches anreichern.** `src/app/api/events/[eventId]/matches/route.ts` ergänzt jedes Team serverseitig um `id` und `logo` über `getDirectory()` + `resolveTeam(index, name, region)`. Die Region kommt aus dem Eventtitel (Liste aus Step 1). `useMatches` übernimmt die Werte statt `findTeam`/`getTeamLogoPath`.
- [ ] **Step 3: `EventsView`.** Liste nach Region gruppiert mit Status („läuft“, „kommt“, „beendet“). Detailansicht: Eventname aus der Liste statt aus der Konstante; eine unbekannte ID zeigt trotzdem die Matches, mit Titel „Event“.
- [ ] **Step 4: Prüfen.** `npm run build`; `/events` zeigt die laufenden Qualifier, `/events/3175` zeigt Matches mit Logos/Initialen und Team-Links.
- [ ] **Step 5: Commit.** `git commit -m "Load VCT events from the scraper"`

### Task 10: Abschlussprüfung

- [ ] **Step 1:** `cd vlrggapi && pytest -q` → grün.
- [ ] **Step 2:** `cd frontend && npm test && npm run lint && npm run build` → grün.
- [ ] **Step 3:** Beide Server starten und die Verifikation aus der Spec im Browser durchgehen (Desktop und 375 px Breite): heutige Matches gegen vlr.gg, offenes Team suchen → Roster → favorisieren → erscheint oben auf der Startseite; Team ohne Logo zeigt Initialen; Scraper aus → Fehlerzustände mit Retry.
- [ ] **Step 4:** README um `npm test` und den Hinweis ergänzen, dass die Teamliste beim ersten Start einige Minuten lädt. Commit `"Document tests and first-start team loading"`.
