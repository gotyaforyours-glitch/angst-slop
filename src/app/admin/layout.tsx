import type { Metadata } from "next";
import Link from "next/link";
import { auth, currentUser } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import { FoldedMark } from "@/components/icons";
import { CmsAuthBoundary } from "@/components/cms/cms-auth-boundary";
import { IconExternal } from "@/components/cms/cms-icons";
import { CmsNavLive } from "@/components/cms/cms-nav-live";
import { CmsStoryRail } from "@/components/cms/cms-story-rail";
import { ConvexProvider } from "@/components/convex-provider";
import { isAllowedCmsAuthor } from "@/lib/cms-auth";
import { getCmsSetupStatus } from "@/lib/cms-env";

export const metadata: Metadata = {
  title: "Workspace",
  robots: { index: false, follow: false },
};

export default async function CmsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const setup = getCmsSetupStatus();
  if (!setup.ready) {
    return <CmsSetupScreen missing={setup.missing} />;
  }

  const session = await auth();
  if (!session.userId) {
    return session.redirectToSignIn({ returnBackUrl: "/admin" });
  }

  let email: string | undefined;
  if (!setup.authorIds.includes(session.userId) && setup.authorEmails.length > 0) {
    const user = await currentUser();
    email = user?.primaryEmailAddress?.emailAddress;
  }

  if (!isAllowedCmsAuthor({ userId: session.userId, email }, setup)) {
    notFound();
  }

  return (
    <ConvexProvider>
      <div className="cms-shell">
        <aside className="cms-rail">
          <div className="cms-rail-head">
            <Link className="cms-brand" href="/admin">
              <FoldedMark className="cms-brand-mark" size={20} />
              <span className="cms-brand-text">
                <span className="cms-brand-name">sorecandy</span>
                <span className="cms-brand-tag">Literary archive</span>
              </span>
            </Link>
          </div>

          <CmsNavLive />
          <CmsStoryRail />

          <div className="cms-rail-foot">
            <Link href="/" target="_blank" rel="noreferrer">
              <IconExternal />
              View public archive
            </Link>
            <div className="cms-identity">
              <span className="cms-identity-avatar" aria-hidden="true">
                A
              </span>
              <span className="cms-identity-text">
                <span className="cms-identity-name">Author</span>
                <span className="cms-identity-role">Signed in</span>
              </span>
            </div>
          </div>
        </aside>

        <main className="cms-main">
          <CmsAuthBoundary>{children}</CmsAuthBoundary>
        </main>
      </div>
    </ConvexProvider>
  );
}

function CmsSetupScreen({ missing }: { missing: string[] }) {
  const needsProductionClerk = missing.includes("CLERK_PRODUCTION_INSTANCE");

  return (
    <div className="cms-shell cms-setup-shell">
      <main className="cms-main">
        <div className="cms-content cms-content-narrow">
          <header className="cms-page-head">
            <div>
              <p className="cms-kicker">Workspace</p>
              <h1>Admin setup required</h1>
              <p className="cms-page-copy">
                Public archive routes stay open. The private CMS waits for
                Convex, Clerk, and the configured author allowlist.
              </p>
              {needsProductionClerk ? (
                <p className="cms-page-copy">
                  The current Vercel production URL is using Clerk development
                  keys. Clerk production auth needs an owned domain with DNS
                  records before the workspace can accept sign-ins.
                </p>
              ) : null}
            </div>
          </header>

          <div className="cms-form-section">
            <h2 className="cms-form-legend">Missing configuration</h2>
            <ul className="cms-setup-list">
              {missing.map((name) => (
                <li key={name}>
                  <code>{name}</code>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
}
