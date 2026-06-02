import { describe, expect, it, vi } from "vitest";
import { issueCmsConvexToken } from "./cms-convex-token";
import type { CmsSetupStatus } from "./cms-env";

const readySetup: CmsSetupStatus = {
  ready: true,
  missing: [],
  authorIds: ["user_author"],
  authorEmails: ["author@example.com"],
};

describe("issueCmsConvexToken", () => {
  it("rejects signed-out requests", async () => {
    const result = await issueCmsConvexToken({
      userId: null,
      getToken: vi.fn(),
      setup: readySetup,
    });

    expect(result).toEqual({ status: 401, error: "AUTH_REQUIRED" });
  });

  it("hides non-author sessions", async () => {
    const result = await issueCmsConvexToken({
      userId: "user_other",
      email: "other@example.com",
      getToken: vi.fn(),
      setup: readySetup,
    });

    expect(result).toEqual({ status: 404, error: "NOT_FOUND" });
  });

  it("mints the Clerk convex template for the configured author", async () => {
    const getToken = vi.fn().mockResolvedValue("convex.jwt");

    const result = await issueCmsConvexToken({
      userId: "user_author",
      getToken,
      setup: readySetup,
    });

    expect(getToken).toHaveBeenCalledWith({ template: "convex" });
    expect(result).toEqual({ status: 200, token: "convex.jwt" });
  });

  it("falls back to the Clerk session token when the convex template is missing", async () => {
    const getToken = vi
      .fn()
      .mockRejectedValueOnce({
        clerkError: true,
        status: 404,
        errors: [
          {
            code: "resource_not_found",
            message: "JWT template not found",
            longMessage: "No JWT template exists with name: convex",
          },
        ],
      })
      .mockResolvedValueOnce("session.jwt");

    const result = await issueCmsConvexToken({
      userId: "user_author",
      getToken,
      setup: readySetup,
    });

    expect(getToken).toHaveBeenNthCalledWith(1, { template: "convex" });
    expect(getToken).toHaveBeenNthCalledWith(2);
    expect(result).toEqual({ status: 200, token: "session.jwt" });
  });

  it("accepts the configured author email when the subject differs", async () => {
    const result = await issueCmsConvexToken({
      userId: "user_new",
      email: "Author@Example.com",
      getToken: vi.fn().mockResolvedValue("convex.jwt"),
      setup: readySetup,
    });

    expect(result).toEqual({ status: 200, token: "convex.jwt" });
  });
});
