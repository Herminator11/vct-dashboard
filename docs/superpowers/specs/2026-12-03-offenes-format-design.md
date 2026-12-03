# VCT-Dashboard: Umbau aufs offene Format (Etappe 1: Spieltag + Teams)

## Context
Mit VCT 2027 starten alle Teams in offenen Qualifiern (die laufen gerade). Die Seite kennt nur eine feste Partnerteam-Liste und alte 2026-Events. Du willst sehen: wer heute spielt, wann, welche Region, Ergebnisse, wer in welchem Team ist, und Teams favorisieren. Turnierbäume und Stats folgen in Etappe 2.

## Entscheidungen
- **Datenweg: Mischform.** Matches live vom Scraper (mit Cache), Teams (ID, Name, Logo, Region) in SQLite.
  Verworfen: nur live (keine verlässliche Suche, Logos lückenhaft); alles synchronisieren (viel Code, Dauerprozess).
- **Reihenfolge:** erst Spieltag + Teams.
- **Startseite:** Favoriten oben, darunter heutige Matches nach Region, einklappbar.

## Befunde
- Europe Qualifier: 431 Teams, nur 78 mit eigenem Logo. Die Event-Seite (`vlr.gg/event/<id>`) enthält Team-ID, Name, Logo.
- Matchlisten liefern nur Teamnamen, keine Team-IDs.
- `favorite/route.ts` erlaubt nur IDs aus `VCT_TEAMS`; die Favoritenseite fragt jedes Team einzeln ab.
- `useHomeMatches.ts` filtert alle Matches ohne Partnerteam weg.

## Schritte

### 0. Ausgangslage
Die früher offenen Änderungen sind inzwischen committet. Auf `design-overhaul/2026-12-03` liegt ein UI-Redesign (Komponenten `TeamLogo`, `MatchList`, `States`, `TeamGrid`; Startseite in `app/page.tsx`; `views/HomeView.tsx` ist ungenutzt). Der Umbau startet auf einem neuen Branch von diesem Stand aus und hält sich an `docs/design-review.md`.

### 1. Scraper (`vlrggapi/`)
- `api/scrapers/events.py`: neue Funktion `vlr_event_teams(event_id)` → `{id, name, logo}` aus `.event-team`; Platzhalter `vlr.png` wird zu leerem Logo. Muster wie `vlr_event_matches` (Cache, `fetch_with_retries`). Route `/v2/events/teams` in `routers/v2_router.py` und `shared_handlers.py`.
- `vlr_events`: Event-ID mit ausgeben (`parse_href_id_slug`).
- `api/scrapers/matches.py`: `_parse_results_page` liefert zusätzlich `unix_timestamp` (`parse_match_timestamp`).
- **Zuerst prüfen:** Die Uhrzeiten von `/matches` haben kein UTC-Attribut, der Code nimmt US-Eastern an. An 2–3 Matches gegen die Match-Detailseite verifizieren, sonst stimmt "heute" nicht.
- Tests in `tests/` mit gekürzten HTML-Fixtures, Test zuerst.

### 2. Teamverzeichnis (`frontend/`)
- `prisma/schema.prisma`: Modell `Team { id (vlr), name, normalizedName (Index), logo?, region, isPartner, updatedAt }`.
- `src/lib/teamDirectory.ts`: holt Events mit Titel "VCT 2027…", lädt deren Teams, upsert. Läuft bei Bedarf, wenn der Stand älter als 6 h ist; die Anfrage wartet nicht darauf. Beim allerersten Start zeigt die Seite "wird geladen".
- Region aus dem Eventtitel (Americas / EMEA / Pacific / China / International).
- `constants/teams.ts` bleibt nur für Partner-Markierung, Aliasse und lokale Logos.
- Zuordnung Name → Team mit `normalizeTeamName` (`utils/findTeam.ts`): nur exakte Treffer. Bei mehrdeutigem Namen innerhalb der Region: kein Link, Ersatzlogo.

### 3. Logos
Reihenfolge: lokales Partnerlogo → vlr-Logo aus dem Verzeichnis → Initialen-Kachel. Die bestehende Komponente `components/TeamLogo.tsx` bekommt einen `name` für die Initialen; `utils/teamLogo.ts` entsprechend anpassen.

### 4. Spieltag (Startseite)
- `app/api/matches/today/route.ts`: führt `upcoming_extended` (inkl. live) und `results` zusammen, blättert nur bis zum Tagesrand (maximal 5 Seiten), filtert auf Titel "VCT …", reichert mit Team-ID, Logo, Region an.
- "Heute" = Kalendertag in der Zeitzone des Browsers; Uhrzeiten lokal.
- `views/HomeView.tsx` + `hooks/useHomeMatches.ts`: Tagesumschalter (gestern / heute / morgen), Block "Deine Teams", darunter Regionen einklappbar mit Anzahl; automatische Aktualisierung alle 60 s.
- `components/MatchCard.tsx`: Turnier und Runde anzeigen, Teamklick über Team-ID.

### 5. Teams und Roster
- `app/api/teams/route.ts`: Suche, Regionsfilter, Seiten zu je 50.
- `views/TeamsView.tsx`: Suchfeld, Filter "Partner" / "Alle", nachladen.
- `app/teams/[teamId]/TeamDetailView.tsx` zeigt Roster bereits; mit offenen Teams (ohne Logo, wenige Daten) prüfen.

### 6. Favoriten
- `getUserId` nach `lib/auth.ts` verschieben.
- `favorite/route.ts`: erlaubt jede ID, die in `Team` oder `VCT_TEAMS` steht.
- Neu `GET /api/favorites` (eine Anfrage statt eine je Team); `app/favorites/page.tsx` und Startseite nutzen sie.
- Stern auch direkt in der Teamliste.

### Aufräumen
`constants/events.ts`: feste 2026-Events durch die Eventliste vom Scraper ersetzen (nur Liste; Detailansicht bleibt wie sie ist).

## Nicht in Etappe 1
Turnierbäume (`bk-bracket`), Gruppentabellen (`wf-ptable`), Event-Statistiken (`st-table`). Alle drei brauchen neue Scraper. Auch keine Benachrichtigungen und keine Spielerfavoriten.

## Risiken
- HTML-Änderungen bei vlr.gg brechen Parser; Fixtures machen das nachvollziehbar.
- Das erste Laden des Verzeichnisses holt viele große Seiten: nacheinander mit Pause.
- Hinter dem Kickoff-Format gibt es widersprüchliche Angaben; nichts davon wird fest einprogrammiert.

## Verifikation
- `pytest` in `vlrggapi/`.
- `npm run build` in `frontend/`.
- Beide Server starten und im Browser prüfen: heutige Matches stimmen stichprobenartig mit vlr.gg überein (Anzahl, Uhrzeit, Ergebnis); offenes Team suchen, Roster öffnen, favorisieren, erscheint oben auf der Startseite; Team ohne Logo zeigt Initialen.
