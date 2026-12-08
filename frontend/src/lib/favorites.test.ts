import { describe, expect, it } from "vitest";
import type { DirectoryTeam } from "../types";
import { buildFavoriteTeams } from "./favorites";

const dir = (id: string, name: string, isPartner = false): DirectoryTeam => ({
  id, name, logo: "https://x/logo.png", region: "EMEA", isPartner,
});

describe("buildFavoriteTeams", () => {
  it("nimmt Teams aus dem Verzeichnis", () => {
    const result = buildFavoriteTeams([{ teamId: "1", teamName: "Alt" }], [dir("1", "Neu", true)]);
    expect(result).toEqual([dir("1", "Neu", true)]);
  });

  it("fällt auf den gespeicherten Namen zurück, wenn das Team im Verzeichnis fehlt", () => {
    const result = buildFavoriteTeams([{ teamId: "9", teamName: "Verschwunden" }], []);
    expect(result).toEqual([{ id: "9", name: "Verschwunden", logo: null, region: "International", isPartner: false }]);
  });

  it("nutzt die ID im Namen, wenn auch kein Name gespeichert ist (Altdaten)", () => {
    const [team] = buildFavoriteTeams([{ teamId: "9", teamName: "" }], []);
    expect(team.name).toBe("Team 9");
  });

  it("behält die Reihenfolge der Favoriten", () => {
    const result = buildFavoriteTeams(
      [{ teamId: "2", teamName: "B" }, { teamId: "1", teamName: "A" }],
      [dir("1", "A"), dir("2", "B")],
    );
    expect(result.map((t) => t.id)).toEqual(["2", "1"]);
  });
});
