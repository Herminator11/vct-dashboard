import { describe, expect, it } from "vitest";
import { collectMatches } from "./collectMatches";
import { buildTeamIndex } from "./teamIndex";

const index = buildTeamIndex([]);
const from = new Date("2026-12-03T00:00:00Z");
const to = new Date("2026-12-04T00:00:00Z");
const item = (ts: string | null) => ({ unix_timestamp: ts, match_event: "Other" });

describe("collectMatches", () => {
  it("marks the result truncated when the page cap ends the loop", async () => {
    // jede Seite endet vor dem Tagesende, der Rand wird nie erreicht
    const fetchPage = async () => [item("2026-12-03 08:00:00")];
    const { truncated } = await collectMatches("upcoming", from, to, index, fetchPage);
    expect(truncated).toBe(true);
  });

  it("is not truncated when the day edge is reached", async () => {
    let calls = 0;
    const fetchPage = async () => {
      calls++;
      return [item(calls === 2 ? "2026-12-05 08:00:00" : "2026-12-03 08:00:00")];
    };
    const { truncated } = await collectMatches("upcoming", from, to, index, fetchPage);
    expect(truncated).toBe(false);
    expect(calls).toBe(2);
  });

  it("is not truncated when pages run out", async () => {
    const fetchPage = async (_s: string, page: number) => (page === 1 ? [item("2026-12-03 08:00:00")] : []);
    const { truncated } = await collectMatches("results", from, to, index, fetchPage);
    expect(truncated).toBe(false);
  });

  it("stops paging and reports truncation when a page has no timestamps", async () => {
    let calls = 0;
    const fetchPage = async () => {
      calls++;
      return [item(null)];
    };
    const { truncated } = await collectMatches("upcoming", from, to, index, fetchPage);
    expect(calls).toBe(1);
    expect(truncated).toBe(true);
  });
});
