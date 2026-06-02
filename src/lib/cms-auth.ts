import type { CmsSetupStatus } from "./cms-env";

export type CmsAuthorIdentity = {
  userId: string;
  email?: string | null;
};

export function isAllowedCmsAuthor(
  identity: CmsAuthorIdentity,
  setup: Pick<CmsSetupStatus, "authorIds" | "authorEmails">,
) {
  const email = identity.email?.toLowerCase();

  return (
    setup.authorIds.includes(identity.userId) ||
    (email ? setup.authorEmails.includes(email) : false)
  );
}
