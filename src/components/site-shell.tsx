import { Show, SignInButton, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { FoldedMark } from "@/components/icons";
import { isClerkRuntimeUsable } from "@/lib/cms-env";

/**
 * Public archive chrome: sticky header with the brand mark and browse nav, the
 * main content slot, and the footer. Shared by the public route group and the
 * global not-found page so a 404 keeps the same frame as the rest of the site.
 */
export function SiteShell({
  children,
  showAuth = true,
}: {
  children: React.ReactNode;
  showAuth?: boolean;
}) {
  return (
    <div className="site-shell">
      <header className="site-header">
        <div className="site-header-inner">
          <Link className="brand" href="/">
            <FoldedMark className="brand-mark" />
            <span className="brand-text">
              <span className="brand-name">Unchi</span>
              <span className="brand-tag">Literary archive</span>
            </span>
          </Link>
          <div className="site-header-actions">
            <SiteNav />
            {showAuth ? <AuthNav /> : null}
          </div>
        </div>
      </header>
      <div className="site-main">{children}</div>
      <SiteFooter />
    </div>
  );
}

export default SiteShell;

function AuthNav() {
  if (!isClerkRuntimeUsable()) {
    return (
      <div className="auth-nav" aria-label="Account">
        <Link className="nav-link auth-action is-primary" href="/admin">
          Login
        </Link>
      </div>
    );
  }

  return (
    <div className="auth-nav" aria-label="Account">
      <Show when="signed-out">
        <SignInButton forceRedirectUrl="/admin" fallbackRedirectUrl="/admin">
          <button className="nav-link auth-action is-primary" type="button">
            Login
          </button>
        </SignInButton>
      </Show>
      <Show when="signed-in">
        <UserButton>
          <UserButton.MenuItems>
            <UserButton.Link
              href="/admin"
              label="Workspace"
              labelIcon={<FoldedMark size={16} />}
            />
          </UserButton.MenuItems>
        </UserButton>
      </Show>
    </div>
  );
}
