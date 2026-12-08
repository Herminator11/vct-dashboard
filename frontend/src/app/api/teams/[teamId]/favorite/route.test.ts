import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  favoriteTeam: { findUnique: vi.fn(), create: vi.fn(), deleteMany: vi.fn() },
  team: { findUnique: vi.fn() },
}));
vi.mock("@/lib/prisma", () => ({ default: db, prisma: db }));
vi.mock("@/lib/session", () => ({ getUserId: vi.fn(async () => "u1") }));

import { POST } from "./route";

const call = () =>
  POST(new Request("http://x/api/teams/5/favorite", { method: "POST" }), { params: Promise.resolve({ teamId: "5" }) });

describe("POST /api/teams/[teamId]/favorite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    db.team.findUnique.mockResolvedValue({ name: "Team Fünf" });
  });

  it("legt den Favoriten mit Namen an", async () => {
    db.favoriteTeam.findUnique.mockResolvedValue(null);
    const res = await call();
    expect(await res.json()).toMatchObject({ isFavorite: true });
    expect(db.favoriteTeam.create).toHaveBeenCalledWith({ data: { userId: "u1", teamId: "5", teamName: "Team Fünf" } });
  });

  it("behandelt einen Unique-Konflikt (parallele Anfrage) als Erfolg", async () => {
    db.favoriteTeam.findUnique.mockResolvedValue(null);
    db.favoriteTeam.create.mockRejectedValue({ code: "P2002" });
    const res = await call();
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ isFavorite: true });
  });

  it("gibt andere Fehler als 500 zurück", async () => {
    db.favoriteTeam.findUnique.mockResolvedValue(null);
    db.favoriteTeam.create.mockRejectedValue(new Error("boom"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await call()).status).toBe(500);
  });

  it("entfernt per deleteMany", async () => {
    db.favoriteTeam.findUnique.mockResolvedValue({ id: "f1" });
    db.favoriteTeam.deleteMany.mockResolvedValue({ count: 0 });
    const res = await call();
    expect(await res.json()).toMatchObject({ isFavorite: false });
    expect(db.favoriteTeam.deleteMany).toHaveBeenCalledWith({ where: { id: "f1" } });
  });
});
