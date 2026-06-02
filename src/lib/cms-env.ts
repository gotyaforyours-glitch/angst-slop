const PLACEHOLDERS = ["replace_", "your-", "your_"];

export type CmsSetupStatus = {
  ready: boolean;
  missing: string[];
  authorIds: string[];
  authorEmails: string[];
};

export function getCmsSetupStatus(): CmsSetupStatus {
  const missing: string[] = [];

  if (!configured(process.env.NEXT_PUBLIC_CONVEX_URL)) {
    missing.push("NEXT_PUBLIC_CONVEX_URL");
  }
  if (!configured(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)) {
    missing.push("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY");
  }
  if (!configured(process.env.CLERK_SECRET_KEY)) {
    missing.push("CLERK_SECRET_KEY");
  }
  if (!configured(process.env.CLERK_JWT_ISSUER_DOMAIN)) {
    missing.push("CLERK_JWT_ISSUER_DOMAIN");
  }

  const authorIds = envList(
    "ANGST_SLOP_AUTHOR_CLERK_USER_ID",
    "ANGST_SLOP_AUTHOR_CLERK_USER_IDS",
  );
  const authorEmails = envList(
    "ANGST_SLOP_AUTHOR_EMAIL",
    "ANGST_SLOP_AUTHOR_EMAILS",
  ).map((email) => email.toLowerCase());

  if (authorIds.length === 0 && authorEmails.length === 0) {
    missing.push("ANGST_SLOP_AUTHOR_CLERK_USER_ID or ANGST_SLOP_AUTHOR_EMAIL");
  }

  return {
    ready: missing.length === 0,
    missing,
    authorIds,
    authorEmails,
  };
}

export function isCmsConfigured() {
  return getCmsSetupStatus().ready;
}

export function configured(value: string | undefined) {
  const trimmed = value?.trim();
  return Boolean(
    trimmed &&
      !PLACEHOLDERS.some((placeholder) =>
        trimmed.toLowerCase().includes(placeholder),
      ),
  );
}

function envList(...names: string[]) {
  return names.flatMap((name) =>
    (process.env[name] ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter(configured),
  );
}
