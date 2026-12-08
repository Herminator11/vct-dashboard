# VCT Dashboard

`frontend/` ist eine Next.js-16-App (App Router, Tailwind 4), `vlrggapi/` die Python-API.

## UI-Regeln

Ziel: ein ruhiges, schnell erfassbares Daten-Dashboard. Kein Landingpage-Look.

- Farben und Radius nur über die Tokens in `frontend/src/index.css`. Keine `gray-*`- oder `red-*`-Klassen in Komponenten.
- Navigation immer mit `next/link`.
- Oberfläche komplett auf Deutsch; Datum und relative Zeit über `Intl` (`frontend/src/utils/format.ts`).
- Eine Akzentfarbe (Karmin), höchstens zwei Schriftgewichte pro Ansicht (400 und 600), Animation nur als Rückmeldung.
- Radius 8 px (`--radius`), Abstände im 4-px-Raster, Schrift Inter.
- Teamlogos immer über `TeamLogo` (dunkle Fläche in beiden Themes).
- Verhaltenskomponenten nicht selbst bauen: shadcn/ui für Dialog, Tabs, Dropdown, Buttons, Inputs; Sonner für Toasts; cmdk nur für die Suche als Command-Menü; Icons aus lucide-react.
- Keine Effekt-Bibliotheken (Aceternity, Magic UI und ähnliche), keine "Eye-Catcher".
- Neue Abhängigkeit nur mit Begründung; vorher React-18-Kompatibilität prüfen.
- Lade-, Leer- und Fehlerzustand müssen unterscheidbar sein. Kein `alert()`.
