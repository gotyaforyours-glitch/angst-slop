"use client";

import type { ReactNode } from "react";
import { Authenticated, AuthLoading, Unauthenticated } from "convex/react";

export function CmsAuthBoundary({ children }: { children: ReactNode }) {
  return (
    <>
      <Authenticated>{children}</Authenticated>
      <AuthLoading>
        <main className="cms-main">
          <div className="cms-content">
            <p className="cms-kicker">Loading</p>
          </div>
        </main>
      </AuthLoading>
      <Unauthenticated>
        <main className="cms-main">
          <div className="cms-content cms-content-narrow">
            <header className="cms-page-head">
              <div>
                <p className="cms-kicker">Workspace</p>
                <h1>Admin auth unavailable</h1>
                <p className="cms-page-copy">
                  The browser session is signed in, but Convex has not received
                  the author token yet. Reload the page after Clerk finishes
                  refreshing the session.
                </p>
              </div>
            </header>
          </div>
        </main>
      </Unauthenticated>
    </>
  );
}
