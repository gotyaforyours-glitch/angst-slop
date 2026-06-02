import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { FoldedMark } from "@/components/icons";
import { siteOrigin } from "@/lib/metadata";

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
  title: {
    default: "Angst Slop - A quiet archive of original angst fiction",
    template: "%s - Angst Slop",
  },
  description:
    "A quiet archive of original angst fiction. Browse by tag, follow ongoing serials or finished stories, and read long chapters in a calm, distraction-free reader.",
  applicationName: "Angst Slop",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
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
              <SiteNav />
            </div>
          </header>
          <div className="site-main">{children}</div>
          <SiteFooter />
        </div>
      </body>
    </html>
  );
}
