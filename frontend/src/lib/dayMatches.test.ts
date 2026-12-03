import { describe, expect, it } from "vitest";
import { groupByRegion, inRange, toDayMatch } from "./dayMatches";
import { buildTeamIndex } from "./teamIndex";
import type { DayMatch, DirectoryTeam, Region } from "../types";

const t = (id: string, name: string, region: Region, logo: string | null = null, isPartner = false): DirectoryTeam => ({
  id, name, logo, region, isPartner,
});

const index = buildTeamIndex([
  t("8185", "DRX", "Pacific", "https://owcdn.net/img/drx.png", true),
  t("20001", "ToBe Gaming", "Pacific", "https://owcdn.net/img/tobe.png"),
  t("30001", "Team Nova", "EMEA"),
  t("30002", "Team Nova", "EMEA"),
]);

const upcoming = {
  team1: "KIWOOM DRX",
  team2: "ToBe Gaming",
  flag1: "mod-kr",
  flag2: "mod-kr",
  score1: "1",
  score2: "0",
  time_until_match: "LIVE",
  match_series: "Playoffs–Lower Round 2",
  match_event: "VCT 2027: Pacific Kickoff - Korea Qualifier",
  unix_timestamp: "2026-12-03 08:00:00",
  match_page: "https://www.vlr.gg/795645/kiwoom-drx-vs-tobe-gaming-vct-2027-pacific-kickoff-korea-qualifier-lr2",
  tournament_icon: "https://owcdn.net/img/640f5ae002674.png",
};

const result = {
  team1: "Team Nova",
  team2: "ToBe Gaming",
  score1: "0",
  score2: "2",
  time_completed: "5h 19m ago",
  round_info: "Playoffs -Upper Final",
  tournament_name: "VCT 2027: EMEA Kickoff - Türkiye Qualifier",
  match_event: "VCT 2027: EMEA Kickoff - Türkiye Qualifier",
  match_series: "Playoffs –Upper Final",
  unix_timestamp: "2026-12-03 01:30:00",
  match_page: "/794134/team-nova-vs-tobe-gaming-vct-2027-emea-kickoff-turkiye-qualifier-uf",
};

describe("toDayMatch", () => {
  it("maps a live upcoming item", () => {
    const m = toDayMatch(upcoming, "upcoming", index);
    expect(m).toMatchObject({
      id: "795645",
      status: "live",
      region: "Pacific",
      startsAt: "2026-12-03T08:00:00.000Z",
      event: "VCT 2027: Pacific Kickoff - Korea Qualifier",
      series: "Playoffs–Lower Round 2",
      score1: "1",
      score2: "0",
    });
  });

  it("maps a not yet started match without scores", () => {
    const m = toDayMatch({ ...upcoming, time_until_match: "Upcoming", score1: "–", score2: "–" }, "upcoming", index);
    expect(m).toMatchObject({ status: "upcoming", score1: null, score2: null });
  });

  it("maps a result with a relative match_page", () => {
    const m = toDayMatch(result, "results", index);
    expect(m).toMatchObject({
      id: "794134",
      status: "completed",
      score1: "0",
      score2: "2",
      region: "EMEA",
      startsAt: "2026-12-03T01:30:00.000Z",
    });
  });

  it("ignores events outside the main VCT", () => {
    expect(toDayMatch({ ...upcoming, match_event: "VCT 2027: Game Changers EMEA Stage 1" }, "upcoming", index)).toBeNull();
    expect(toDayMatch({ ...result, match_event: "China National Tournament Season 7: Finals" }, "results", index)).toBeNull();
  });

  it("ignores VCT events without a known region", () => {
    expect(toDayMatch({ ...upcoming, match_event: "VCT 2027: Something" }, "upcoming", index)).toBeNull();
  });

  it("ignores items without a usable id", () => {
    expect(toDayMatch({ ...upcoming, match_page: "" }, "upcoming", index)).toBeNull();
    expect(toDayMatch(null, "upcoming", index)).toBeNull();
  });

  it("sets team id and logo when resolveTeam is unique", () => {
    const m = toDayMatch(upcoming, "upcoming", index)!;
    // Partner über Alias: lokales Logo
    expect(m.team1).toEqual({ name: "KIWOOM DRX", id: "8185", logo: "/logos/teams/drx.png" });
    expect(m.team2).toEqual({ name: "ToBe Gaming", id: "20001", logo: "https://owcdn.net/img/tobe.png" });
  });

  it("leaves the id empty for ambiguous or unknown teams", () => {
    const m = toDayMatch({ ...result, team2: "Nobody Esports" }, "results", index)!;
    expect(m.team1).toEqual({ name: "Team Nova", id: null, logo: null });
    expect(m.team2).toEqual({ name: "Nobody Esports", id: null, logo: null });
  });

  it("keeps startsAt null without a timestamp", () => {
    expect(toDayMatch({ ...upcoming, unix_timestamp: "" }, "upcoming", index)!.startsAt).toBeNull();
  });
});

const match = (over: Partial<DayMatch>): DayMatch => ({
  id: "1",
  team1: { name: "A", id: null, logo: null },
  team2: { name: "B", id: null, logo: null },
  score1: null,
  score2: null,
  status: "upcoming",
  startsAt: null,
  event: "VCT 2027: EMEA Kickoff",
  series: "",
  region: "EMEA",
  ...over,
});

describe("inRange", () => {
  // 3. Dezember in Europe/Berlin
  const from = new Date("2026-12-02T23:00:00Z");
  const to = new Date("2026-12-03T23:00:00Z");

  it("includes the start of the range and a late match", () => {
    expect(inRange(match({ startsAt: "2026-12-02T23:00:00.000Z" }), from, to)).toBe(true);
    expect(inRange(match({ startsAt: "2026-12-03T22:30:00.000Z" }), from, to)).toBe(true);
  });

  it("excludes matches after the end", () => {
    expect(inRange(match({ startsAt: "2026-12-03T23:30:00.000Z" }), from, to)).toBe(false);
    expect(inRange(match({ startsAt: "2026-12-03T23:00:00.000Z" }), from, to)).toBe(false);
  });

  const now = new Date("2026-12-03T12:00:00Z");
  const yesterday = [new Date("2026-12-01T23:00:00Z"), new Date("2026-12-02T23:00:00Z")] as const;
  const tomorrow = [new Date("2026-12-03T23:00:00Z"), new Date("2026-12-04T23:00:00Z")] as const;

  it("excludes upcoming matches without a start time", () => {
    expect(inRange(match({ startsAt: null, status: "upcoming" }), from, to, now)).toBe(false);
  });

  it("shows a live match without a start time only today", () => {
    const live = match({ startsAt: null, status: "live" });
    expect(inRange(live, from, to, now)).toBe(true);
    expect(inRange(live, ...yesterday, now)).toBe(false);
    expect(inRange(live, ...tomorrow, now)).toBe(false);
  });

  it("shows a live match that started late the previous local day today, and yesterday by its start", () => {
    // 23:30 Berlin am 2.12.
    const live = match({ startsAt: "2026-12-02T22:30:00.000Z", status: "live" });
    expect(inRange(live, from, to, new Date("2026-12-02T23:30:00Z"))).toBe(true);
    expect(inRange(live, ...yesterday, new Date("2026-12-02T23:30:00Z"))).toBe(true);
    expect(inRange(live, ...tomorrow, new Date("2026-12-02T23:30:00Z"))).toBe(false);
  });
});

describe("groupByRegion", () => {
  it("keeps the region order, drops empty regions and sorts live first, then by time", () => {
    const groups = groupByRegion([
      match({ id: "p1", region: "Pacific", startsAt: "2026-12-03T08:00:00.000Z" }),
      match({ id: "i1", region: "International", startsAt: "2026-12-03T10:00:00.000Z" }),
      match({ id: "a2", region: "Americas", startsAt: "2026-12-03T22:00:00.000Z" }),
      match({ id: "a1", region: "Americas", startsAt: "2026-12-03T20:00:00.000Z" }),
      match({ id: "a3", region: "Americas", startsAt: "2026-12-03T23:00:00.000Z", status: "live" }),
      match({ id: "a4", region: "Americas", startsAt: null, status: "live" }),
    ]);
    expect(groups.map((g) => g.region)).toEqual(["Americas", "Pacific", "International"]);
    expect(groups[0].matches.map((m) => m.id)).toEqual(["a3", "a4", "a1", "a2"]);
  });

  it("returns nothing for no matches", () => {
    expect(groupByRegion([])).toEqual([]);
  });
});
