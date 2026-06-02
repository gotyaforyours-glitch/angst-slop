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

  it("creates the Clerk convex template and retries when the template is missing", async () => {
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
      .mockResolvedValueOnce("convex.jwt");
    const createConvexTemplate = vi.fn().mockResolvedValue(true);

    const result = await issueCmsConvexToken({
      userId: "user_author",
      getToken,
      createConvexTemplate,
      setup: readySetup,
    });

    expect(getToken).toHaveBeenNthCalledWith(1, { template: "convex" });
    expect(createConvexTemplate).toHaveBeenCalledOnce();
    expect(getToken).toHaveBeenNthCalledWith(2, { template: "convex" });
    expect(result).toEqual({ status: 200, token: "convex.jwt" });
  });

  it("returns unavailable when the missing convex template cannot be created", async () => {
    const getToken = vi.fn().mockRejectedValue({
      clerkError: true,
      status: 404,
      errors: [
        {
          code: "resource_not_found",
          message: "JWT template not found",
        },
      ],
    });
    const createConvexTemplate = vi.fn().mockResolvedValue(false);

    const result = await issueCmsConvexToken({
      userId: "user_author",
      getToken,
      createConvexTemplate,
      setup: readySetup,
    });

    expect(createConvexTemplate).toHaveBeenCalledOnce();
    expect(getToken).toHaveBeenCalledOnce();
    expect(result).toEqual({ status: 503, error: "CONVEX_TOKEN_UNAVAILABLE" });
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
