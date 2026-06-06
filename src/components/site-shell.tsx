import Link from "next/link";
import { AuthNav } from "@/components/auth-nav";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { FoldedMark } from "@/components/icons";
import { isClerkRuntimeUsable } from "@/lib/cms-env";
import type { PublicSocialAccount } from "@/lib/content";

/**
 * Public archive chrome: sticky header with the brand mark and browse nav, the
 * main content slot, and the footer. Shared by the public route group and the
 * global not-found page so a 404 keeps the same frame as the rest of the site.
 */
export function SiteShell({
  children,
  showAuth = true,
  socialAccounts = [],
}: {
  children: React.ReactNode;
  showAuth?: boolean;
  socialAccounts?: PublicSocialAccount[];
}) {
  return (
    <div className="site-shell">
      <header className="site-header">
        <div className="site-header-inner">
          <Link className="brand" href="/">
            <FoldedMark className="brand-mark" />
            <span className="brand-text">
              <span className="brand-name">sorecandy</span>
              <span className="brand-tag">salt air / old wounds</span>
            </span>
          </Link>
          <div className="site-header-actions">
            <SiteNav />
            {showAuth ? (
              <AuthNav clerkRuntimeUsable={isClerkRuntimeUsable()} />
            ) : null}
          </div>
        </div>
      </header>
      <div className="site-main">{children}</div>
      <SiteFooter socialAccounts={socialAccounts} />
    </div>
  );
}

export default SiteShell;
