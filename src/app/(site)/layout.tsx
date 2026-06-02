import { SiteShell } from "@/components/site-shell";

/**
 * Public archive layout. Wraps every reader-facing route in the site chrome.
 * The CMS lives outside this group and renders its own workflow shell instead.
 */
export default function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <SiteShell>{children}</SiteShell>;
}
