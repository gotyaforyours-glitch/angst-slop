import { describe, expect, it } from "vitest";
import { readableStoryStatus } from "./public-story-policy";

describe("public story visibility policy", () => {
  it("keeps ongoing and completed stories public", () => {
    expect(readableStoryStatus("ongoing", 0)).toBe("ongoing");
    expect(readableStoryStatus("completed", 0)).toBe("completed");
  });

  it("treats published chapters as the readable signal for draft stories", () => {
    expect(readableStoryStatus("draft", 1)).toBe("ongoing");
  });

  it("keeps draft, hidden, and archived stories private without published chapters", () => {
    expect(readableStoryStatus("draft", 0)).toBeUndefined();
    expect(readableStoryStatus("hidden", 1)).toBeUndefined();
    expect(readableStoryStatus("archived", 1)).toBeUndefined();
  });
});
