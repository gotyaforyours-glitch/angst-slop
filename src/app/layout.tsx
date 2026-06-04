import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import "./globals.css";
import { isClerkRuntimeUsable } from "@/lib/cms-env";
import { siteOrigin } from "@/lib/metadata";

const clerkLocalization = {
  signIn: {
    start: {
      title: "Sign in to sorecandy",
      titleCombined: "Sign in to sorecandy",
      subtitle: "Use the author account to open the private workspace.",
      subtitleCombined: "Use the author account to open the private workspace.",
    },
  },
};

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
  title: {
    default: "sorecandy - Melancholic light novel archive",
    template: "%s - sorecandy",
  },
  description:
    "pen against paper. words on the screen. digital footprints of a wandering mind. A home for melancholic light novels, fractured romance, and stories that taste like salt air, old wounds, and sweetness sharp enough to hurt.",
  applicationName: "sorecandy",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const content = isClerkRuntimeUsable() ? (
    <ClerkProvider
      localization={clerkLocalization}
      publishableKey={publishableKey}
    >
      {children}
    </ClerkProvider>
  ) : (
    children
  );

  return (
    <html lang="en">
      <body suppressHydrationWarning>{content}</body>
    </html>
  );
}
