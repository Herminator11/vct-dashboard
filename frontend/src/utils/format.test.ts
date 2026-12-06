import { describe, expect, it } from "vitest";
import { formatEventDates } from "./format";

describe("formatEventDates", () => {
  it("translates ranges and open ends", () => {
    expect(formatEventDates("Jan 15—Feb 9")).toBe("15. Jan. – 9. Feb.");
    expect(formatEventDates("Mar 3—18")).toBe("3. März – 18. März");
    expect(formatEventDates("May 1—TBD")).toBe("1. Mai – offen");
    expect(formatEventDates("TBD")).toBe("offen");
  });

  it("keeps unknown text", () => {
    expect(formatEventDates("sometime soon")).toBe("sometime soon");
  });
});
