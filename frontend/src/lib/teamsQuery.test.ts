import { describe, expect, it } from "vitest";
import { MIN_QUERY_LENGTH, buildTeamsQuery } from "./teamsQuery";

describe("buildTeamsQuery", () => {
  it("setzt nur die Seite ohne Filter", () => {
    expect(buildTeamsQuery({}, 1)).toBe("page=1");
  });

  it("nimmt Suche, Region und Partnerfilter mit", () => {
    const params = new URLSearchParams(buildTeamsQuery({ q: "1 TRY", region: "EMEA", partner: true }, 3));
    expect(params.get("q")).toBe("1 TRY");
    expect(params.get("region")).toBe("EMEA");
    expect(params.get("partner")).toBe("1");
    expect(params.get("page")).toBe("3");
  });

  it("lässt zu kurze Suchbegriffe weg und trimmt", () => {
    expect(buildTeamsQuery({ q: " a " }, 1)).toBe("page=1");
    expect(new URLSearchParams(buildTeamsQuery({ q: "  kru " }, 1)).get("q")).toBe("kru");
    expect(MIN_QUERY_LENGTH).toBe(2);
  });
});
