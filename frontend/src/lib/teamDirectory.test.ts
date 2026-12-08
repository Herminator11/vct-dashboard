import { afterEach, describe, expect, it, vi } from "vitest";
import type { DirectoryTeam } from "../types";

const db = vi.hoisted(() => ({
  team: {
    findMany: vi.fn(),
    upsert: vi.fn(),
    create: vi.fn(),
    createMany: vi.fn(),
    aggregate: vi.fn(),
  },
  $transaction: vi.fn(),
}));
vi.mock("./prisma", () => ({ prisma: db, default: db }));

import { ensureFreshDirectory, mergeEventTeams, refreshTeamDirectory, seedPartners } from "./teamDirectory";

const LOGO = "https://owcdn.net/img/team.png";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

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

  it("keeps the VCT_TEAMS name for partners and only takes the logo from vlr", () => {
    const merged = mergeEventTeams(new Map(), "EMEA", [{ id: "2593", name: "FNATIC", logo: LOGO }]);
    expect(merged.get("2593")).toEqual({
      id: "2593", name: "Fnatic", logo: LOGO, region: "EMEA", isPartner: true,
    });
  });
});

describe("seedPartners", () => {
  it("inserts only missing partner rows and never updates existing ones", async () => {
    db.team.findMany.mockResolvedValue([{ id: "2593" }]);
    db.team.createMany.mockResolvedValue({ count: 47 });
    await seedPartners();
    expect(db.team.upsert).not.toHaveBeenCalled();
    const rows = db.team.createMany.mock.calls[0][0].data as { id: string; name: string; isPartner: boolean }[];
    expect(rows.some((row) => row.id === "2593")).toBe(false);
    expect(rows.find((row) => row.id === "624")).toMatchObject({ name: "Paper Rex", isPartner: true, region: "Pacific" });
  });
});

describe("refreshTeamDirectory", () => {
  it("writes nothing when the scraper is unreachable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("ECONNREFUSED")));
    db.team.findMany.mockResolvedValue([]);
    await expect(refreshTeamDirectory()).rejects.toThrow("ECONNREFUSED");
    expect(db.team.upsert).not.toHaveBeenCalled();
    expect(db.team.create).not.toHaveBeenCalled();
    expect(db.team.createMany).not.toHaveBeenCalled();
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it("writes nothing when every event's team list fails", async () => {
    const ok = (segments: unknown[]) => ({ ok: true, status: 200, json: async () => ({ data: { segments } }) });
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      if (url.includes("q=upcoming")) return ok([{ id: "1", title: "VCT 2027: EMEA Kickoff" }]);
      if (url.includes("q=completed")) return ok([]);
      return { ok: false, status: 500, json: async () => ({}) };
    }));
    db.team.findMany.mockResolvedValue([]);
    await expect(refreshTeamDirectory()).rejects.toThrow("HTTP 500");
    expect(db.team.upsert).not.toHaveBeenCalled();
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it("skips a failing event and writes the rest", async () => {
    const ok = (segments: unknown[]) => ({ ok: true, status: 200, json: async () => ({ data: { segments } }) });
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      if (url.includes("q=upcoming")) {
        return ok([{ id: "1", title: "VCT 2027: EMEA Kickoff" }, { id: "2", title: "VCT 2027: China Kickoff" }]);
      }
      if (url.includes("q=completed")) return ok([]);
      if (url.endsWith("event_id=1")) return { ok: false, status: 500, json: async () => ({}) };
      return ok([{ id: "99999", name: "Open Team", logo: null }]);
    }));
    db.team.findMany.mockResolvedValue([]);
    await refreshTeamDirectory();
    expect(db.team.upsert.mock.calls.some(([args]) => args.where.id === "99999")).toBe(true);
    expect(db.$transaction).toHaveBeenCalledOnce();
  });
});

describe("ensureFreshDirectory", () => {
  it("does not rerun right after a successful run that found no open teams", async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ data: { segments: [] } }) }));
    vi.stubGlobal("fetch", fetchMock);
    db.team.aggregate.mockResolvedValue({ _max: { updatedAt: null } });
    db.team.findMany.mockResolvedValue([]);
    const state = globalThis as unknown as { teamDirectoryRefresh?: Promise<void> | null };
    ensureFreshDirectory();
    await state.teamDirectoryRefresh;
    const calls = fetchMock.mock.calls.length;
    ensureFreshDirectory();
    await state.teamDirectoryRefresh;
    expect(calls).toBeGreaterThan(0);
    expect(fetchMock).toHaveBeenCalledTimes(calls);
  });
});
