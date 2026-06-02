import type { CmsSetupStatus } from "./cms-env";
import { isAllowedCmsAuthor } from "./cms-auth";

type GetToken = (options?: { template?: "convex" }) => Promise<string | null>;

export type CmsConvexTokenRequest = {
  userId: string | null;
  email?: string | null;
  getToken: GetToken;
  createConvexTemplate?: () => Promise<boolean>;
  setup: CmsSetupStatus;
};

export type CmsConvexTokenResult =
  | { status: 200; token: string }
  | { status: 401 | 404 | 503; error: string };

export async function issueCmsConvexToken({
  userId,
  email,
  getToken,
  createConvexTemplate = createClerkConvexTemplate,
  setup,
}: CmsConvexTokenRequest): Promise<CmsConvexTokenResult> {
  if (!setup.ready) {
    return { status: 503, error: "CMS_NOT_CONFIGURED" };
  }

  if (!userId) {
    return { status: 401, error: "AUTH_REQUIRED" };
  }

  if (!isAllowedCmsAuthor({ userId, email }, setup)) {
    return { status: 404, error: "NOT_FOUND" };
  }

  const token = await getCmsToken(getToken, createConvexTemplate);
  if (!token) {
    return { status: 503, error: "CONVEX_TOKEN_UNAVAILABLE" };
  }

  return { status: 200, token };
}

async function getCmsToken(
  getToken: GetToken,
  createConvexTemplate: () => Promise<boolean>,
) {
  const token = await tryGetConvexTemplateToken(getToken);
  if (token.status === "ready") {
    return token.value;
  }
  if (token.status === "unavailable") {
    return null;
  }

  const created = await createConvexTemplate();
  if (!created) {
    return null;
  }

  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (attempt > 0) {
      await waitForTemplateCreation(attempt);
    }
    const retryToken = await tryGetConvexTemplateToken(getToken);
    if (retryToken.status === "ready") {
      return retryToken.value;
    }
    if (retryToken.status === "unavailable") {
      return null;
    }
  }

  return null;
}

async function tryGetConvexTemplateToken(getToken: GetToken) {
  try {
    const token = await getToken({ template: "convex" });
    return token
      ? ({ status: "ready", value: token } as const)
      : ({ status: "unavailable" } as const);
  } catch (error) {
    return isMissingConvexTemplateError(error)
      ? ({ status: "missing-template" } as const)
      : ({ status: "unavailable" } as const);
  }
}

async function createClerkConvexTemplate() {
  const secretKey = process.env.CLERK_SECRET_KEY?.trim();
  if (!secretKey) {
    return false;
  }

  const response = await fetch("https://api.clerk.com/v1/jwt_templates", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: "convex",
      claims: {
        aud: "convex",
        name: "{{user.full_name}}",
        email: "{{user.primary_email_address}}",
        picture: "{{user.image_url}}",
      },
      lifetime: 3600,
      allowed_clock_skew: 5,
      custom_signing_key: false,
    }),
  }).catch(() => null);
  if (!response) {
    return false;
  }

  if (response.ok) {
    return true;
  }

  if (response.status !== 422) {
    return false;
  }

  const data = (await response.json().catch(() => null)) as {
    errors?: { code?: string }[];
  } | null;
  return Boolean(
    data?.errors?.some((error) => error.code === "form_identifier_exists"),
  );
}

function waitForTemplateCreation(attempt: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, attempt * 500);
  });
}

function isMissingConvexTemplateError(error: unknown) {
  if (!error || typeof error !== "object") {
    return false;
  }

  const maybeClerkError = error as {
    status?: number;
    clerkError?: boolean;
    errors?: { code?: string; message?: string; longMessage?: string }[];
  };

  return Boolean(
    maybeClerkError.clerkError &&
      maybeClerkError.status === 404 &&
      maybeClerkError.errors?.some(
        (entry) =>
          entry.code === "resource_not_found" &&
          [entry.message, entry.longMessage]
            .filter(Boolean)
            .some((message) => message?.includes("JWT template")),
      ),
  );
}
