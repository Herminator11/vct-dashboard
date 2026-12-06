// Datum und relative Zeit auf Deutsch. Die API liefert englische Texte.
const relative = new Intl.RelativeTimeFormat("de", { numeric: "always", style: "short" });
const day = new Intl.DateTimeFormat("de-DE", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
const clock = new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

const MINUTES = { w: 10080, d: 1440, h: 60, m: 1 } as const;

/** Negative Differenz = Vergangenheit */
export function formatRelative(diffMs: number): string {
  const minutes = Math.round(Math.abs(diffMs) / 60000);
  if (minutes < 1) return "gerade eben";
  const sign = diffMs < 0 ? -1 : 1;
  if (minutes >= 1440) return relative.format(sign * Math.floor(minutes / 1440), "day");
  if (minutes >= 60) return relative.format(sign * Math.floor(minutes / 60), "hour");
  return relative.format(sign * minutes, "minute");
}

/** "3h 3m ago", "1d 3h ago", "2h 27m from now" */
export function formatApiRelative(text: string): string | null {
  const past = /\bago\b/i.test(text);
  if (!past && !/from now/i.test(text)) return null;
  let minutes = 0;
  for (const [, amount, unit] of text.matchAll(/(\d+)\s*([wdhm])(?![a-z])/gi)) {
    minutes += Number(amount) * MINUTES[unit.toLowerCase() as keyof typeof MINUTES];
  }
  return minutes ? formatRelative((past ? -1 : 1) * minutes * 60000) : null;
}

/** "Mon, May 18, 2026" -> "Mo., 18. Mai 2026"; Unbekanntes bleibt stehen */
export function formatDay(text: string): string {
  const date = new Date(text);
  return isNaN(date.getTime()) ? text : day.format(date);
}

/** "2026-12-03 07:00:00" (UTC) oder ISO mit Zone ("2026-12-03T07:00:00.000Z") -> lokale Zeit */
export function formatUtcTimestamp(text: string): string | null {
  const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(text);
  const date = new Date(hasZone ? text : text.replace(" ", "T") + "Z");
  return isNaN(date.getTime()) ? null : clock.format(date);
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const GERMAN_MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];

/** Übersetzt Zeiträume wie "joined in November 2025" oder "January 2025 – November 2025" */
export function translatePeriod(text: string): string {
  return text
    .replace(/^joined in /i, "seit ")
    .replace(/^left in /i, "bis ")
    .replace(/present/i, "heute")
    .replace(new RegExp(MONTHS.join("|"), "g"), (month) => GERMAN_MONTHS[MONTHS.indexOf(month)]);
}

const shortDay = new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "short", timeZone: "UTC" });

/** Event-Zeitraum ohne Jahr: "Sep 15—Oct 3", "Jan 15—18", "Sep 15—TBD"; Unbekanntes bleibt stehen */
export function formatEventDates(text: string): string {
  let month = -1;
  const parts = text.split(/\s*[—–-]\s*/).map((part) => {
    if (/^tbd$/i.test(part)) return "offen";
    const match = part.match(/^(?:([A-Za-z]{3})[a-z]*\s*)?(\d{1,2})$/);
    if (!match) return null;
    if (match[1]) month = MONTHS.findIndex((name) => name.startsWith(match[1]));
    // Das Jahr ist beliebig, nur ein Schaltjahr wegen des 29. Februar
    return month < 0 ? null : shortDay.format(Date.UTC(2028, month, Number(match[2])));
  });
  return parts.includes(null) ? text : parts.join(" – ");
}
