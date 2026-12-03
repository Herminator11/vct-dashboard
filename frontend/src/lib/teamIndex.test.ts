import { describe, expect, it } from "vitest";
import { buildTeamIndex, resolveTeam } from "./teamIndex";
import type { DirectoryTeam, Region } from "../types";

const t = (id: string, name: string, region: Region, isPartner = false): DirectoryTeam => ({
  id, name, logo: null, region, isPartner,
});

describe("resolveTeam", () => {
  it("ignores accents and case", () => {
    const idx = buildTeamIndex([t("2355", "KRÜ Esports", "Americas", true), t("1", "Other", "EMEA")]);
    expect(resolveTeam(idx, "KRU", "Americas")?.id).toBe("2355");
  });
  it("uses partner aliases and tags", () => {
    const idx = buildTeamIndex([t("188", "Cloud9", "Americas", true)]);
    expect(resolveTeam(idx, "Cloud 9", "Americas")?.id).toBe("188");
    expect(resolveTeam(idx, "C9", "Americas")?.id).toBe("188");
  });
  it("does not apply partner aliases to other teams", () => {
    const idx = buildTeamIndex([t("999", "Some Team", "Americas")]);
    expect(resolveTeam(idx, "Cloud 9", "Americas")).toBeNull();
  });
  it("returns null when ambiguous", () => {
    const idx = buildTeamIndex([t("1", "Team Nova", "EMEA"), t("2", "Team Nova", "EMEA")]);
    expect(resolveTeam(idx, "Team Nova", "EMEA")).toBeNull();
  });
  it("disambiguates by region only", () => {
    const idx = buildTeamIndex([t("1", "Team Nova", "EMEA"), t("2", "Team Nova", "Pacific")]);
    expect(resolveTeam(idx, "Team Nova", "EMEA")?.id).toBe("1");
    expect(resolveTeam(idx, "Team Nova", null)).toBeNull();
  });
  it("searches all regions for International/null via names and aliases", () => {
    const idx = buildTeamIndex([t("188", "Cloud9", "Americas", true)]);
    expect(resolveTeam(idx, "Cloud9", "International")?.id).toBe("188");
    expect(resolveTeam(idx, "Cloud 9", null)?.id).toBe("188");
  });
  it("does not use partner tags without a regional region", () => {
    const idx = buildTeamIndex([t("624", "Paper Rex", "Pacific", true)]);
    expect(resolveTeam(idx, "PRX", null)).toBeNull();
    expect(resolveTeam(idx, "PRX", "International")).toBeNull();
    expect(resolveTeam(idx, "PRX", "Pacific")?.id).toBe("624");
  });
  it("returns null when a partner tag collides with an open team name in the region", () => {
    const idx = buildTeamIndex([t("624", "Paper Rex", "Pacific", true), t("77", "PRX", "Pacific")]);
    expect(resolveTeam(idx, "PRX", "Pacific")).toBeNull();
  });
  it("resolves an open team by its own name for International despite a foreign partner tag", () => {
    const idx = buildTeamIndex([t("624", "Paper Rex", "Pacific", true), t("77", "PRX", "EMEA")]);
    expect(resolveTeam(idx, "PRX", "International")?.id).toBe("77");
  });
  it("has no substring matches", () => {
    const idx = buildTeamIndex([t("1", "Team Nova", "EMEA")]);
    expect(resolveTeam(idx, "Nova", "EMEA")).toBeNull();
  });
});
