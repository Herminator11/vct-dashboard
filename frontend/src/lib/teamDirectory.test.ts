import { describe, expect, it } from "vitest";
import { mergeEventTeams } from "./teamDirectory";
import type { DirectoryTeam } from "../types";

const LOGO = "https://owcdn.net/img/team.png";

describe("mergeEventTeams", () => {
  it("gives a new team the event region and marks only VCT_TEAMS ids as partners", () => {
    const merged = mergeEventTeams(new Map(), "EMEA", [
      { id: "99999", name: "Open Team", logo: null },
      { id: "2593", name: "Fnatic", logo: LOGO },
    ]);
    expect(merged.get("99999")).toEqual({
      id: "99999", name: "Open Team", logo: null, region: "EMEA", isPartner: false,
    });
    expect(merged.get("2593")?.isPartner).toBe(true);
  });

  it("keeps a regional region when the team shows up in an International event", () => {
    const existing = new Map<string, DirectoryTeam>([
      ["99999", { id: "99999", name: "Open Team", logo: null, region: "Pacific", isPartner: false }],
    ]);
    const merged = mergeEventTeams(existing, "International", [
      { id: "99999", name: "Open Team", logo: null },
    ]);
    expect(merged.get("99999")?.region).toBe("Pacific");
  });

  it("replaces an International region once a regional event is seen", () => {
    const first = mergeEventTeams(new Map(), "International", [{ id: "99999", name: "Open Team", logo: null }]);
    const merged = mergeEventTeams(first, "Americas", [{ id: "99999", name: "Open Team", logo: null }]);
    expect(merged.get("99999")?.region).toBe("Americas");
  });

  it("does not overwrite an existing logo with null", () => {
    const existing = new Map<string, DirectoryTeam>([
      ["99999", { id: "99999", name: "Open Team", logo: LOGO, region: "EMEA", isPartner: false }],
    ]);
    const merged = mergeEventTeams(existing, "EMEA", [{ id: "99999", name: "Open Team", logo: null }]);
    expect(merged.get("99999")?.logo).toBe(LOGO);
  });

  it("normalizes protocol-relative logos and drops placeholders", () => {
    const merged = mergeEventTeams(new Map(), "EMEA", [
      { id: "1", name: "A", logo: "//owcdn.net/img/a.png" },
      { id: "3", name: "B", logo: "/img/vlr/tmp/vlr.png" },
    ]);
    expect(merged.get("1")?.logo).toBe("https://owcdn.net/img/a.png");
    expect(merged.get("3")?.logo).toBeNull();
  });

  it("keeps the VCT_TEAMS region for partner teams", () => {
    const merged = mergeEventTeams(new Map(), "Americas", [{ id: "2593", name: "Fnatic", logo: null }]);
    expect(merged.get("2593")?.region).toBe("EMEA");
    const intl = mergeEventTeams(new Map(), "International", [{ id: "624", name: "Paper Rex", logo: null }]);
    expect(intl.get("624")?.region).toBe("Pacific");
  });

  it("does not mutate the input map and skips invalid ids", () => {
    const existing = new Map<string, DirectoryTeam>();
    const merged = mergeEventTeams(existing, "EMEA", [
      { id: "abc", name: "Bad", logo: null },
      { id: "5", name: "Good", logo: null },
    ]);
    expect(existing.size).toBe(0);
    expect([...merged.keys()]).toEqual(["5"]);
  });
});
