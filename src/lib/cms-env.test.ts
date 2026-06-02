import { afterEach, describe, expect, it } from "vitest";
import { getCmsSetupStatus } from "./cms-env";

const keys = [
  "NEXT_PUBLIC_CONVEX_URL",
  "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
  "CLERK_SECRET_KEY",
  "CLERK_JWT_ISSUER_DOMAIN",
  "ANGST_SLOP_AUTHOR_CLERK_USER_ID",
  "ANGST_SLOP_AUTHOR_CLERK_USER_IDS",
  "ANGST_SLOP_AUTHOR_EMAIL",
  "ANGST_SLOP_AUTHOR_EMAILS",
  "VERCEL_ENV",
] as const;

const original = new Map<string, string | undefined>();

for (const key of keys) {
  original.set(key, process.env[key]);
}

afterEach(() => {
  for (const key of keys) {
    const value = original.get(key);
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
});

describe("cms setup env", () => {
  it("reports missing values when setup is incomplete", () => {
    clearEnv();

    const status = getCmsSetupStatus();

    expect(status.ready).toBe(false);
    expect(status.missing).toEqual([
      "NEXT_PUBLIC_CONVEX_URL",
      "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
      "CLERK_SECRET_KEY",
      "CLERK_JWT_ISSUER_DOMAIN",
      "ANGST_SLOP_AUTHOR_CLERK_USER_ID or ANGST_SLOP_AUTHOR_EMAIL",
    ]);
  });

  it("rejects placeholder values", () => {
    clearEnv();
    process.env.NEXT_PUBLIC_CONVEX_URL = "https://your-convex-deployment.convex.cloud";
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = "replace_with_key";
    process.env.CLERK_SECRET_KEY = "replace_with_secret";
    process.env.CLERK_JWT_ISSUER_DOMAIN = "https://your-clerk-issuer.clerk.accounts.dev";
    process.env.ANGST_SLOP_AUTHOR_EMAIL = "replace_with_author@example.com";

    const status = getCmsSetupStatus();

    expect(status.ready).toBe(false);
    expect(status.authorEmails).toEqual([]);
  });

  it("accepts exact author IDs and lowercases author emails", () => {
    clearEnv();
    process.env.NEXT_PUBLIC_CONVEX_URL = "https://honest-raven-123.convex.cloud";
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = "pk_test_live";
    process.env.CLERK_SECRET_KEY = "sk_test_live";
    process.env.CLERK_JWT_ISSUER_DOMAIN = "https://kind-bison-22.clerk.accounts.dev";
    process.env.ANGST_SLOP_AUTHOR_CLERK_USER_IDS = "user_one, user_two";
    process.env.ANGST_SLOP_AUTHOR_EMAILS = "Author@Example.com, second@example.com";

    const status = getCmsSetupStatus();

    expect(status.ready).toBe(true);
    expect(status.missing).toEqual([]);
    expect(status.authorIds).toEqual(["user_one", "user_two"]);
    expect(status.authorEmails).toEqual(["author@example.com", "second@example.com"]);
  });

  it("rejects Clerk development keys in Vercel production", () => {
    clearEnv();
    process.env.VERCEL_ENV = "production";
    process.env.NEXT_PUBLIC_CONVEX_URL = "https://honest-raven-123.convex.cloud";
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = "pk_test_abc";
    process.env.CLERK_SECRET_KEY = "sk_test_abc";
    process.env.CLERK_JWT_ISSUER_DOMAIN = "https://kind-bison-22.clerk.accounts.dev";
    process.env.ANGST_SLOP_AUTHOR_EMAIL = "author@example.com";

    const status = getCmsSetupStatus();

    expect(status.ready).toBe(false);
    expect(status.missing).toContain("CLERK_PRODUCTION_INSTANCE");
  });
});

function clearEnv() {
  for (const key of keys) {
    delete process.env[key];
  }
}
