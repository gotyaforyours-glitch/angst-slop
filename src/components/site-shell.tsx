import {
  Show,
  SignInButton,
  SignUpButton,
  UserButton,
} from "@clerk/nextjs";
import Link from "next/link";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { FoldedMark } from "@/components/icons";
import { configured } from "@/lib/cms-env";

/**
 * Public archive chrome: sticky header with the brand mark and browse nav, the
 * main content slot, and the footer. Shared by the public route group and the
 * global not-found page so a 404 keeps the same frame as the rest of the site.
 */
export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="site-shell">
      <header className="site-header">
        <div className="site-header-inner">
          <Link className="brand" href="/">
            <FoldedMark className="brand-mark" />
            <span className="brand-text">
              <span className="brand-name">Angst Slop</span>
              <span className="brand-tag">Literary archive</span>
            </span>
          </Link>
          <div className="site-header-actions">
            <SiteNav />
            <AuthNav />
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
  if (
    !configured(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) ||
    !configured(process.env.CLERK_SECRET_KEY)
  ) {
    return null;
  }

  return (
    <div className="auth-nav" aria-label="Account">
      <Show when="signed-out">
        <SignInButton>
          <button className="nav-link auth-action" type="button">
            Sign in
          </button>
        </SignInButton>
        <SignUpButton>
          <button className="nav-link auth-action is-primary" type="button">
            Sign up
          </button>
        </SignUpButton>
      </Show>
      <Show when="signed-in">
        <UserButton />
      </Show>
    </div>
  );
}
