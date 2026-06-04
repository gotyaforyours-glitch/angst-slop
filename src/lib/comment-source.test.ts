import { describe, expect, it } from "vitest";
import { firstForwardedAddress, hashCommentSource } from "./comment-source";

describe("comment source hashing", () => {
  it("uses only the first forwarded address", () => {
    expect(firstForwardedAddress("203.0.113.10, 198.51.100.2")).toBe(
      "203.0.113.10",
    );
  });

  it("hashes source inputs without exposing raw header values", () => {
    const sourceHash = hashCommentSource({
      address: "203.0.113.10",
      userAgent: "UnitTestBrowser",
    });

    expect(sourceHash).toMatch(/^sha256:[a-f0-9]{64}$/);
    expect(sourceHash).not.toContain("203.0.113.10");
    expect(sourceHash).not.toContain("UnitTestBrowser");
    expect(sourceHash).toBe(
      hashCommentSource({
        address: "203.0.113.10",
        userAgent: "UnitTestBrowser",
      }),
    );
  });
});
