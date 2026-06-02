import { SiteShell } from "@/components/site-shell";
import { EmptyState } from "@/components/empty-state";

export default function NotFound() {
  return (
    <SiteShell showAuth={false}>
      <main className="not-found-frame">
        <EmptyState
          title="We couldn't find that page"
          action={{ href: "/", label: "Return to the archive" }}
        >
          The page you were looking for may have moved, or it was never public.
          Drafts and scheduled chapters stay private until they are released.
        </EmptyState>
      </main>
    </SiteShell>
  );
}
