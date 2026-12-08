import { describe, expect, it } from "vitest";
import { initials, resolveLogo } from "./teamLogo";

describe("initials", () => {
  it("uses first letters of two words", () => expect(initials("Rvani Tyz")).toBe("RT"));
  it("handles digits", () => expect(initials("1 TRY")).toBe("1T"));
  it("uses first two letters of a single word", () => expect(initials("LOUD")).toBe("LO"));
  it("falls back to a question mark", () => {
    expect(initials("")).toBe("?");
    expect(initials("   ")).toBe("?");
  });
});

describe("resolveLogo", () => {
  it("prefers the local partner logo", () => {
    expect(resolveLogo({ name: "LOUD", logo: "https://x/y.png" }, "LOUD")).toBe("/logos/teams/loud.png");
  });
  it("resolves partner by raw name without a directory team", () => {
    expect(resolveLogo(null, "LOUD Esports")).toBe("/logos/teams/loud.png");
  });
  it("uses the logo of an open team", () => {
    expect(resolveLogo({ name: "Rvani Tyz", logo: "https://x/rt.png" }, "Rvani Tyz")).toBe("https://x/rt.png");
  });
  it("returns null without any logo", () => {
    expect(resolveLogo({ name: "Rvani Tyz", logo: null }, "Rvani Tyz")).toBeNull();
    expect(resolveLogo(null, "Rvani Tyz")).toBeNull();
  });
  it("ignores placeholder logos", () => {
    expect(resolveLogo({ name: "A", logo: "https://x/vlr.png" }, "A")).toBeNull();
  });
});
