import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import {
  Cormorant_Garamond,
  IBM_Plex_Mono,
  Space_Grotesk,
} from "next/font/google";
import "./globals.css";
import { isClerkRuntimeUsable } from "@/lib/cms-env";
import { siteOrigin } from "@/lib/metadata";

const displayFont = Cormorant_Garamond({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-display-loaded",
});

const uiFont = Space_Grotesk({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-ui-loaded",
});

const monoFont = IBM_Plex_Mono({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-mono-loaded",
});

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
    "pen against paper. words on the screen. digital footprints of a wandering mind. a home for melancholic light novels, fractured romance, and stories that taste like salt air, old wounds, and sweetness sharp enough to hurt.",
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

  const fontVariables = `${uiFont.variable} ${displayFont.variable} ${monoFont.variable}`;

  return (
    <html lang="en" className={fontVariables}>
      <body suppressHydrationWarning>
        {content}
      </body>
    </html>
  );
}
