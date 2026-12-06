import type { Region } from "../types";

// Nur Haupt-VCT-Events: das Präfix "VCT 20" schließt Challengers-Ligen aus, Game Changers wird extra gefiltert
export const isVctEvent = (title: string): boolean =>
  /^VCT 20/.test(title) && !/game\s*changers/i.test(title);

const REGION_PATTERNS: [RegExp, Region][] = [
  [/\bamericas?\b/i, "Americas"],
  [/\bemea\b/i, "EMEA"],
  [/\bpacific\b/i, "Pacific"],
  [/\bchina\b/i, "China"],
  [/\b(masters|champions)\b/i, "International"],
];

export const regionFromEventTitle = (title: string): Region | null =>
  REGION_PATTERNS.find(([pattern]) => pattern.test(title))?.[1] ?? null;

// vlr.gg liefert protokollrelative URLs und Platzhalter-Bilder
export const normalizeLogo = (url: string | null | undefined): string | null => {
  if (!url) return null;
  if (url.includes("vlr.png") || url.includes("sil.png")) return null;
  return url.startsWith("//") ? `https:${url}` : url;
};
