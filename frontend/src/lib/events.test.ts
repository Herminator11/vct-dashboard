import { describe, expect, it } from "vitest";
import type { DirectoryTeam } from "../types";
import { buildTeamIndex } from "./teamIndex";
import { enrichEventMatches, isRegion, sortEvents, statusLabel, toEvent } from "./events";

const raw = (over: Record<string, unknown> = {}) => ({
  id: "3175",
  title: "VCT 2027: EMEA Kickoff - Europe Open Qualifier",
  status: "ongoing",
  dates: "Nov 21—Dec 7",
  thumb: "//owcdn.net/img/a.png",
  url_path: "https://www.vlr.gg/event/3175/x",
  ...over,
});

describe("statusLabel", () => {
  it("maps scraper values to German labels", () => {
    expect(statusLabel("ongoing")).toBe("läuft");
    expect(statusLabel("Upcoming")).toBe("kommt");
    expect(statusLabel("completed")).toBe("beendet");
    expect(statusLabel("")).toBeNull();
  });
});

describe("toEvent", () => {
  it("maps a VCT event", () => {
    expect(toEvent(raw())).toEqual({
      id: "3175",
      name: "VCT 2027: EMEA Kickoff - Europe Open Qualifier",
      region: "EMEA",
      status: "läuft",
      dates: "Nov 21—Dec 7",
      logo: "https://owcdn.net/img/a.png",
    });
  });
  it("falls back to the id in url_path", () => {
    expect(toEvent(raw({ id: undefined }))?.id).toBe("3175");
  });
  it("skips non-VCT, unknown region, unknown status, bad input", () => {
    expect(toEvent(raw({ title: "VCT 2027: Game Changers EMEA" }))).toBeNull();
    expect(toEvent(raw({ title: "VCT 2027: Something" }))).toBeNull();
    expect(toEvent(raw({ status: "?" }))).toBeNull();
    expect(toEvent(raw({ id: undefined, url_path: "" }))).toBeNull();
    expect(toEvent(null)).toBeNull();
  });
});

describe("sortEvents", () => {
  it("puts running first, then upcoming, then completed, stable otherwise", () => {
    const e = (id: string, status: "läuft" | "kommt" | "beendet") =>
      ({ id, name: id, region: "EMEA" as const, status, dates: "", logo: null });
    const sorted = sortEvents([e("a", "beendet"), e("b", "kommt"), e("c", "läuft"), e("d", "kommt")]);
    expect(sorted.map((x) => x.id)).toEqual(["c", "b", "d", "a"]);
  });
});

describe("isRegion", () => {
  it("validates region values", () => {
    expect(isRegion("EMEA")).toBe(true);
    expect(isRegion("Mars")).toBe(false);
    expect(isRegion(null)).toBe(false);
  });
});

describe("enrichEventMatches", () => {
  const teams: DirectoryTeam[] = [
    { id: "1", name: "Rvani Tyz", logo: "https://owcdn.net/t.png", region: "EMEA", isPartner: false },
  ];
  const index = buildTeamIndex(teams);
  it("adds id and logo to known teams only", () => {
    const [m] = enrichEventMatches(
      [{ match_id: "9", status: "Completed", team1: { name: "Rvani Tyz", score: "2" }, team2: { name: "Nobody", score: "0" } }],
      index,
      "EMEA",
    );
    expect(m.team1).toMatchObject({ name: "Rvani Tyz", score: "2", id: "1", logo: "https://owcdn.net/t.png" });
    expect(m.team2).toMatchObject({ name: "Nobody", id: null, logo: null });
    expect(m.match_id).toBe("9");
  });
  it("tolerates TBD and bad items", () => {
    const out = enrichEventMatches([{ team1: { name: "TBD" } }, null, "x"], index, null);
    expect(out).toHaveLength(1);
    expect(out[0].team1).toMatchObject({ name: "TBD", id: null });
    expect(out[0].team2).toMatchObject({ name: "TBD", id: null });
  });
});
