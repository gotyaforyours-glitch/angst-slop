import type { CmsSetupStatus } from "./cms-env";
import { isAllowedCmsAuthor } from "./cms-auth";

type GetToken = (options: { template: "convex" }) => Promise<string | null>;

export type CmsConvexTokenRequest = {
  userId: string | null;
  email?: string | null;
  getToken: GetToken;
  setup: CmsSetupStatus;
};

export type CmsConvexTokenResult =
  | { status: 200; token: string }
  | { status: 401 | 404 | 503; error: string };

export async function issueCmsConvexToken({
  userId,
  email,
  getToken,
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

  const token = await getToken({ template: "convex" });
  if (!token) {
    return { status: 503, error: "CONVEX_TOKEN_UNAVAILABLE" };
  }

  return { status: 200, token };
}
