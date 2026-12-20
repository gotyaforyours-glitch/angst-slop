import { SiteShell } from "@/components/site-shell";
import { StatsBeacon } from "@/components/stats-beacon";
import { getPublicArchive } from "@/lib/content";

/**
 * Public archive layout. Wraps every reader-facing route in the site chrome.
 * The CMS lives outside this group and renders its own workflow shell instead.
 */
export default async function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const archive = await getPublicArchive();
  return (
    <SiteShell socialAccounts={archive.socialAccounts ?? []}>
      {children}
      <StatsBeacon />
    </SiteShell>
  );
}
