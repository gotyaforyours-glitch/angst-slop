import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import "./globals.css";
import { isClerkRuntimeUsable } from "@/lib/cms-env";
import { siteOrigin } from "@/lib/metadata";

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
  title: {
    default: "Unchi - A tiny archive of original fiction",
    template: "%s - Unchi",
  },
  description:
    "Unchi is a tiny archive of original stories, written slowly and kept simple. Browse by tag, follow ongoing serials or finished stories, and read in a calm, distraction-free reader.",
  applicationName: "Unchi",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const content = isClerkRuntimeUsable() ? (
    <ClerkProvider publishableKey={publishableKey}>{children}</ClerkProvider>
  ) : (
    children
  );

  return (
    <html lang="en">
      <body>{content}</body>
    </html>
  );
}
