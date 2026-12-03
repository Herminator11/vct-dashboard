import { describe, expect, it } from "vitest";
import { isVctEvent, normalizeLogo, regionFromEventTitle } from "./vct";

describe("isVctEvent", () => {
  it("accepts VCT events, rejects Game Changers and others", () => {
    expect(isVctEvent("VCT 2027: EMEA Kickoff - Europe Open Qualifier")).toBe(true);
    expect(isVctEvent("VCT 2027: Game Changers EMEA")).toBe(false);
    expect(isVctEvent("Challengers League 2027")).toBe(false);
    expect(isVctEvent("Valorant Champions Tour 2027: X")).toBe(false);
    expect(isVctEvent("VCT Ascension 2027")).toBe(false);
  });
});

describe("regionFromEventTitle", () => {
  it("maps titles to regions", () => {
    expect(regionFromEventTitle("VCT 2027: Pacific Kickoff - Japan Qualifier")).toBe("Pacific");
    expect(regionFromEventTitle("VCT 2027: Americas Cup 1")).toBe("Americas");
    expect(regionFromEventTitle("VCT 2027: China Kickoff")).toBe("China");
    expect(regionFromEventTitle("VCT 2027: Masters Santiago")).toBe("International");
    expect(regionFromEventTitle("VCT 2027: Champions")).toBe("International");
    expect(regionFromEventTitle("VCT 2027: Something")).toBeNull();
    // regionales Wort gewinnt vor Champions/Masters
    expect(regionFromEventTitle("VCT 2027: Champions - EMEA Last Chance Qualifier")).toBe("EMEA");
  });
});

describe("normalizeLogo", () => {
  it("normalizes urls and drops placeholders", () => {
    expect(normalizeLogo("//owcdn.net/img/a.png")).toBe("https://owcdn.net/img/a.png");
    expect(normalizeLogo("/img/vlr/tmp/vlr.png")).toBeNull();
    expect(normalizeLogo("https://x/sil.png")).toBeNull();
    expect(normalizeLogo("")).toBeNull();
    expect(normalizeLogo(null)).toBeNull();
    expect(normalizeLogo(undefined)).toBeNull();
  });
});
