# Design Review: VCT Dashboard (Variante A)

Stand: 2026-12-03, Branch `fix/review-findings` (`be74034`).

## Wie geprüft wurde

Produktions-Build in einer Testkopie mit leerer Datenbank und Testkonto, Live-Daten der Python-API. Alle Routen bei 375 px und 1440 px, Light und Dark; Suche nur 1440 px, weil sie darunter nicht existiert. Fehlerzustände mit abgefangenen `/api/*`-Antworten (502) bei 1440 px. Kontraste und Breiten wurden im Browser gemessen; Verläufe berücksichtigt die Kontrastmessung nicht.

Pfade sind relativ zu `frontend/src/`. Aufwand: **S** unter 1 Std., **M** 1–3 Std., **L** mehr.

## Hoch

| # | Befund | Wo | Aufwand |
|---|---|---|---|
| H1 | **Spielerseite ist immer leer.** Name „Spieler“, alle Werte „-“, obwohl die API Daten liefert. Der Hook speichert schon `segments[0]`, die View liest noch einmal `.segments[0]`. | `hooks/usePlayerDetails.ts`, `views/PlayerDetailView.tsx` | S |
| H2 | **Seitliches Scrollen auf Mobil** auf jeder Route: 810 px Seitenbreite bei 375 px, eingeloggt 921 px. Ursache ist die einzeilige Kopfzeile. | `components/Header.tsx` | M |
| H3 | **Suche unter 1024 px nicht vorhanden** (`hidden lg:block`). | `components/SearchBar.tsx` | M |
| H4 | **Teamnamen werden auf Mobil abgeschnitten und vom Ergebnisfeld überdeckt.** Bei 1440 px bricht das Ergebnis auf der Startseite um („2 :“ / „0“). | `components/MatchCard.tsx` | M |
| H5 | **Weiße und helle Logos sind im Light Mode fast unsichtbar** (z. B. Evil Geniuses, MIBR, Paper Rex, ZETA, VARREL, Team Secret). | Team-Kacheln, Match-Karten, Suche | M |
| H6 | **Ladefehler sieht aus wie „keine Daten“**: Startseite „keine Matches geplant“, Event „Keine Matches gefunden“, Spieler leere Werte. Nur die Teamseite meldet den Fehler. Bei Favoriten ist es laut Code ebenso. | `app/page.tsx`, `hooks/useMatches.ts`, `hooks/usePlayerDetails.ts`, `app/favorites/page.tsx` | M |
| H7 | **Keine einzige echte Verlinkung** (0 `<a>` auf allen Routen). Kein Öffnen in neuem Tab. Logo und Teamnamen in Match-Karten sind klickbare `div`s und per Tastatur nicht erreichbar. Die Match-Karte ist ein Button ohne Funktion. | `Header`, `MatchCard`, `TeamsView`, `EventCard`, Favoriten, Roster | M |
| H8 | **Login-Dialog**: Escape schließt nicht, keine Dialog-Rolle, Fokus wird nicht hineingesetzt und nicht gehalten, Labels nicht mit Feldern verknüpft, Schließen-Knopf ohne Namen. | `components/Header.tsx` | M |
| H9 | **Textkontrast unter 4,5:1**, siehe Tabelle unten. | durchgehend | M (mit Tokens) |

## Mittel

| # | Befund | Wo | Aufwand |
|---|---|---|---|
| M1 | **Event-Suche findet nie etwas**, obwohl das Feld „Teams oder Events suchen“ verspricht („masters“: 0 Treffer). Der Hook liefert nur Teams. | `hooks/useSearch.ts`, `components/SearchBar.tsx` | S |
| M2 | Suche ohne Pfeiltasten, Escape und „Keine Treffer“. | `components/SearchBar.tsx` | M |
| M3 | „Home“ ist auf Team-, Spieler- und Event-Detailseiten als aktiv markiert. | `components/Header.tsx` | S |
| M4 | `alert()` für Login-Fehler und Favoriten; sonstige Favoritenfehler landen nur in der Konsole. | `Header`, `hooks/useFavoriteTeam.ts` | M |
| M5 | Deutsch und Englisch gemischt: „2h ago“, „MON, MAY 18, 2026“, „Sign in“, „Active Roster“, „Overall Stats“, „Past Teams“. | mehrere | M |
| M6 | Beendete Event-Matches zeigen „TBD“ als Uhrzeit (jede Zeile). | `hooks/useMatches.ts` | S |
| M7 | Token aus `index.css` werden nicht genutzt; überall direkte `gray-*`/`red-*`-Klassen. | durchgehend | L |
| M8 | **KI-Look**: Slogan-Hero mit farbigem Wort (füllt den ersten Bildschirm vor den Daten), fast überall `font-black`, `rounded-3xl`, Hover-Vergrößerung und -Anheben, Verlaufsrahmen mit Glaseffekt bei Events, pulsierender Punkt, Emoji als Theme-Schalter. | `app/page.tsx`, `EventCard`, `TeamsView`, `Header` | L |
| M9 | Ladeanzeigen uneinheitlich (Skeleton und Spinner); die Skeletons haben eine andere Form als die echten Karten. | `MatchCardSkeleton`, `TeamDetailSkeleton` | M |
| M10 | Keine `h1` auf irgendeiner Seite; Theme-Knopf ohne Namen. | durchgehend | S |
| M11 | „Nicht eingeloggt“ bei Favoriten bietet keinen Anmelde-Knopf. | `app/favorites/page.tsx` | S |

## Niedrig

| # | Befund | Wo | Aufwand |
|---|---|---|---|
| N1 | `views/HomeView.tsx` ist eine ungenutzte Kopie der Startseite. Löschen nur nach Rückfrage. | `views/HomeView.tsx` | S |
| N2 | Favoriten fragen jedes Team einzeln ab. Eine Sammelabfrage bräuchte eine neue API-Route. | `app/favorites/page.tsx` | M |
| N3 | `components.json` und `components/ui/button.tsx` sind nur halb eingerichtet (Button außerhalb von `src`). | `frontend/` | S |
| N4 | Roster: Klassenfehler `w-pngh-10` beim Platzhalterbild. | `app/teams/[teamId]/TeamDetailView.tsx` | S |
| N5 | Debug-Ausgaben mit `console.log` im Browser. | Hooks | S |
| N6 | ESLint meldet 12 Fehler und 23 Warnungen (v. a. `<img>`, `any`). | durchgehend | L |

## Gemessene Kontraste (Mindestwert 4,5:1)

| Element | Light | Dark |
|---|---|---|
| Aktiver Menüpunkt (rot auf Rosa) | 3,26 | 4,16 |
| „★ Favoriten“ aktiv | 1,77 | ok in der Messung |
| Weißer Text auf `red-500` („Teams entdecken“, Filter) | 3,81 | 3,81 |
| „VS“ und Doppelpunkt im Ergebnis | 2,36 | – |
| Region unter Teamnamen | 2,60 | 3,67 |
| Statistik-Beschriftungen Spieler | 2,60 | – |
| Status „Anstehend“/„Beendet“, Feldlabels | ok in der Messung | 3,67 |

## Fokus

Buttons zeigen den Standardrahmen des Browsers, Eingabefelder einen roten Ring. Sichtbar ist der Fokus also meist. Das Problem sind die nicht erreichbaren Elemente (H7) und der Dialog (H8).

## Punkte aus dem Prompt

Alle bestätigt: seitliches Scrollen, Suche auf Mobil, „VS“-Feld, Buttons statt Links, Login-Popup, „Home“ aktiv, Fehler als leer, `alert()`, Sprachmix, „TBD“, Skeletons, KI-Look. Neu hinzugekommen sind H1, H5, M1, N1 und N4.
