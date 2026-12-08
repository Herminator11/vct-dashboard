// Lokale Kalendertage hängen von der Zeitzone ab; Node liest TZ bei jeder Datumsoperation neu
process.env.TZ = "Europe/Berlin";

import { describe, expect, it } from "vitest";
import { dayRange, localDateKey, msUntilNextLocalMidnight } from "./dayMatches";

const iso = (range: { from: Date; to: Date }) => [range.from.toISOString(), range.to.toISOString()];

describe("dayRange", () => {
  const now = new Date("2026-12-03T12:00:00Z");

  it("covers the local calendar day and its neighbours", () => {
    expect(iso(dayRange("today", now))).toEqual(["2026-12-02T23:00:00.000Z", "2026-12-03T23:00:00.000Z"]);
    expect(iso(dayRange("yesterday", now))).toEqual(["2026-12-01T23:00:00.000Z", "2026-12-02T23:00:00.000Z"]);
    expect(iso(dayRange("tomorrow", now))).toEqual(["2026-12-03T23:00:00.000Z", "2026-12-04T23:00:00.000Z"]);
  });

  it("moves to the next day right after local midnight", () => {
    // 00:30 Berlin am 4.12.
    expect(iso(dayRange("today", new Date("2026-12-03T23:30:00Z")))).toEqual([
      "2026-12-03T23:00:00.000Z",
      "2026-12-04T23:00:00.000Z",
    ]);
  });

  it("has 23 hours on the spring DST day and 25 on the autumn one", () => {
    expect(iso(dayRange("today", new Date("2027-03-28T12:00:00Z")))).toEqual([
      "2027-03-27T23:00:00.000Z",
      "2027-03-28T22:00:00.000Z",
    ]);
    expect(iso(dayRange("today", new Date("2026-10-25T12:00:00Z")))).toEqual([
      "2026-10-24T22:00:00.000Z",
      "2026-10-25T23:00:00.000Z",
    ]);
    // Morgen über die Umstellung hinweg
    expect(iso(dayRange("tomorrow", new Date("2027-03-27T12:00:00Z")))).toEqual([
      "2027-03-27T23:00:00.000Z",
      "2027-03-28T22:00:00.000Z",
    ]);
  });
});

describe("localDateKey", () => {
  it("uses the local, not the UTC date", () => {
    expect(localDateKey(new Date("2026-12-03T22:59:00Z"))).toBe("2026-12-03");
    expect(localDateKey(new Date("2026-12-03T23:00:00Z"))).toBe("2026-12-04");
  });
});

describe("msUntilNextLocalMidnight", () => {
  it("counts to the next local midnight, also across DST", () => {
    expect(msUntilNextLocalMidnight(new Date("2026-12-03T22:30:00Z"))).toBe(30 * 60 * 1000);
    // 28.3.2027 12:00 MESZ -> 29.3. 00:00 MESZ = 12 h; 27.3. 23:30 MEZ -> 28.3. 00:00 MEZ = 30 min
    expect(msUntilNextLocalMidnight(new Date("2027-03-28T10:00:00Z"))).toBe(12 * 60 * 60 * 1000);
    expect(msUntilNextLocalMidnight(new Date("2027-03-27T22:30:00Z"))).toBe(30 * 60 * 1000);
    // 28.3. 00:30 MEZ -> 29.3. 00:00 MESZ = 22,5 h (Tag mit 23 h)
    expect(msUntilNextLocalMidnight(new Date("2027-03-27T23:30:00Z"))).toBe(22.5 * 60 * 60 * 1000);
  });
});
