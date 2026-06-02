import { describe, expect, it } from "vitest";
import { isAllowedCmsAuthor } from "./cms-auth";

const setup = {
  authorIds: ["user_primary"],
  authorEmails: ["author@example.com"],
};

describe("cms author authorization", () => {
  it("allows a matching Clerk subject", () => {
    expect(
      isAllowedCmsAuthor({ userId: "user_primary", email: null }, setup),
    ).toBe(true);
  });

  it("allows a matching author email when a different user ID is configured", () => {
    expect(
      isAllowedCmsAuthor({ userId: "user_other", email: "Author@Example.com" }, setup),
    ).toBe(true);
  });

  it("rejects identities that match neither configured author key", () => {
    expect(
      isAllowedCmsAuthor({ userId: "user_other", email: "reader@example.com" }, setup),
    ).toBe(false);
  });
});
