import type { Metadata } from "next";
import "./globals.css";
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
      <body>{children}</body>
    </html>
  );
}
