# Prompt: UI-Overhaul für das VCT Dashboard (Review, eigener Branch, A/B-Vergleich)

> In Claude Code im Projektordner starten mit: `Führe docs/ui-overhaul-prompt.md aus.`

---

Du arbeitest im VCT Dashboard. Führe die Phasen **der Reihe nach** aus und fasse jede in 3-5 Zeilen zusammen. Warte nur an den Stellen, die mit **STOPP** markiert sind, oder wenn eine Information fehlt, die du nicht aus dem Projekt ableiten kannst.

## Ziel

Ein ruhiges, schnell erfassbares **Daten-Dashboard** für Matches, Teams und Events. Kein Landingpage-Look.

## Grundregeln

- Keine Änderungen an Datenmodellen, Auth, Rate-Limits, Security-Headern oder der Python-API.
- Kleine Logikänderungen im Frontend sind **erlaubt**, wenn ein UI-Problem sie braucht (Fehlerzustände, Datumsformat, aktive Navigation, Login-Rückmeldung). Nenne sie im Commit.
- Lösche nichts ohne Rückfrage. Bestehende `CLAUDE.md` ergänzen, nicht überschreiben.
- Keine erfundenen URLs oder Installationsbefehle. Bei Unsicherheit offizielle Doku lesen.
- Nicht pushen, nicht mergen.

## Bekannter Stand (vor Beginn prüfen, er kann veraltet sein)

- Next.js 16 (App Router), React 18, Tailwind 4 (keine Config-Datei, Tokens in `frontend/src/index.css`), npm, App liegt in `frontend/`.
- Frontend: `npm run dev` (nur 127.0.0.1). API: in `vlrggapi/` mit `.venv/bin/uvicorn main:app --port 8000`.
- `npm run lint` ruft `next lint` auf, das es in Next 16 nicht mehr gibt. Kein Linter eingerichtet.
- Typecheck hat Altfehler (`ignoreDeprecations` in `tsconfig.json`, ungenutzte Variablen).
- shadcn ist nur halb eingerichtet: `components.json` ist da, `frontend/components/ui/button.tsx` liegt außerhalb von `src` und wird nicht verwendet.
- Die Token in `index.css` werden von den Komponenten nicht genutzt (direkte `gray-*`/`red-*`-Klassen).

## Phase 0: Ausgangslage

1. `git status`. Bei uncommitteten oder untracked Dateien: **STOPP** und fragen (committen, stashen oder liegen lassen).
2. Aktuellen Branch notieren: Er ist **Variante A**.
3. Stack und Befehle bestätigen. Typecheck und Build einmal ausführen und die **vorhandenen** Fehler festhalten.
4. Fragen, ob die Altfehler und das Lint-Skript vorab repariert werden sollen. **STOPP**.

## Phase 1: Design Review (nur lesen)

Bei laufender App mit Screenshots bei 375 px und 1440 px, **Light und Dark Mode**. Routen: `/`, `/teams`, `/teams/[teamId]`, `/events`, `/events/[eventId]`, `/players/[playerId]`, `/favorites` (aus- und eingeloggt), Login-Dialog, Suche.

Prüfe mindestens diese bereits beobachteten Punkte nach:
- Seitliches Scrollen auf Mobil; Suche dort nicht erreichbar.
- "VS"-Feld überdeckt Teamnamen in `MatchCard`.
- Navigation über Buttons statt Links; klickbare `div`s; Button ohne Funktion.
- Login-Popup ohne Escape, Dialog-Rolle, Fokusführung und verknüpfte Labels.
- "Home" auf Detailseiten als aktiv markiert.
- Ladefehler erscheint als "keine Matches"; Meldungen per `alert()`.
- Deutsch und Englisch gemischt; "TBD" als Zeit bei beendeten Matches.
- Skeletons passen nicht zur echten Kartenform.
- KI-Look: Slogan-Hero mit farbigem Wort, überall `font-black`, sehr runde Ecken, Hover-Vergrößerung, Verläufe, Glaseffekt, pulsierender Punkt, Emoji als Theme-Schalter.

Dazu Kontraste messen und Fokuszustände prüfen. Ergebnis nach `docs/design-review.md`, priorisiert (hoch, mittel, niedrig) mit Aufwand. **STOPP** zur Freigabe.

## Phase 2: Richtung und Regeln

1. Zwei bis drei Token-Vorschläge (Farben Light/Dark, Radius, Schriftgewichte, Abstände), je mit kurzem Beispiel. **STOPP** zur Auswahl.
2. In `CLAUDE.md` den Abschnitt "UI-Regeln" anlegen:
   - Farben und Radius nur über Tokens.
   - Navigation immer mit `next/link`.
   - Oberfläche komplett auf Deutsch; Datum und relative Zeit über `Intl`.
   - Eine Akzentfarbe, höchstens zwei Schriftgewichte pro Ansicht, Animation nur als Rückmeldung.
   - Verhaltenskomponenten nicht selbst bauen: shadcn/ui für Dialog, Tabs, Dropdown, Buttons, Inputs; Sonner für Toasts; cmdk nur, falls die Suche zum Command-Menü wird; Icons aus lucide-react.
   - Keine Effekt-Bibliotheken (Aceternity, Magic UI und ähnliche), keine "Eye-Catcher".
   - Neue Abhängigkeit nur mit Begründung; vorher React-18-Kompatibilität prüfen.
3. Optional: Wenn der Skill `pick-ui-library` (Quelle: `github.com/emilkowalski/skills`) helfen soll, Quelle und `SKILL.md` zeigen und erst nach Zustimmung installieren. Die UI-Regeln haben Vorrang.

## Phase 3: Umbau

1. `git switch -c design-overhaul/<YYYY-MM-DD>` vom Branch aus Phase 0.
2. Punkte mit hoher und mittlerer Priorität umsetzen, in dieser Reihenfolge: Bedienfehler und Mobil, Tokens, Komponenten, Zustände und Texte.
3. Kleine, thematisch getrennte Commits.

**Fertig ist es erst, wenn:**
- kein seitliches Scrollen bei 375 px auf allen Routen,
- Navigation und Suche auf Mobil erreichbar,
- alles per Tastatur bedienbar mit sichtbarem Fokus,
- Teams, Events und Spieler sind echte Links,
- Textkontrast mindestens 4,5:1,
- Lade-, Leer- und Fehlerzustand sind unterscheidbar,
- kein `alert()` mehr,
- keine neuen Typecheck-Fehler und der Build läuft durch.

Prüfe jeden Punkt einzeln und berichte ehrlich, was nicht erfüllt ist. Liste neue Abhängigkeiten auf.

## Phase 4: A/B-Vergleich

1. Variante A: `git worktree add ../ab-variant-a <branch-aus-phase-0>`. Dort `npm ci`, `npx prisma generate`, und `frontend/.env.local` sowie `frontend/prisma/dev.db` hineinkopieren (nicht committen, Inhalte nicht ausgeben).
2. A auf Port 3201, B auf Port 3202, beide gegen dieselbe Python-API.
3. Playwright (Dev-Abhängigkeit). **Alle `/api/*`-Antworten mit festen Testdaten abfangen** (`page.route`), auch Fehler- und Leerzustände, und die Uhrzeit fixieren, damit A und B dieselben Daten zeigen. Nur Testkonten und erfundene Daten verwenden.
4. Screenshots mit identischen Namen nach `ab-test/screenshots/a/` und `b/` (375 px und 1440 px, Light und Dark).
5. `ab-test/index.html` ohne Build und externe Abhängigkeiten:
   - Ansichten: nebeneinander, Schieberegler, Umschalten per Taste.
   - Auswahl von Seite, Breite und Theme.
   - Änderungsliste pro Seite mit Commits; Token-Vergleich vorher/nachher.
   - Bewertung "A / B / egal" mit Notiz in `localStorage`, Export als Markdown.
   - Für Klicktests nur Links auf beide Server, **keine iframes** (die Security-Header verbieten das).
6. Datei im Browser öffnen und Bildpfade und Schalter testen.

## Abschluss

Kurze Übersicht: Änderungen an `CLAUDE.md`, Pfade zu Review und Vergleich, Branch und Commits, neue Abhängigkeiten, nicht erfüllte Kriterien, und wie ich B übernehme (Merge) oder verwerfe (Branch löschen, `git worktree remove ../ab-variant-a`). Kein Merge und kein Push ohne ausdrückliche Ansage.
