import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import "./globals.css";
import { isClerkRuntimeUsable } from "@/lib/cms-env";
import { siteOrigin } from "@/lib/metadata";

const clerkLocalization = {
  signIn: {
    start: {
      title: "Sign in to Unchi",
      titleCombined: "Sign in to Unchi",
      subtitle: "Use the author account to open the private workspace.",
      subtitleCombined: "Use the author account to open the private workspace.",
    },
  },
  signUp: {
    start: {
      title: "Create your Unchi author account",
      titleCombined: "Create your Unchi author account",
      subtitle: "Use this only for the configured author workspace.",
      subtitleCombined: "Use this only for the configured author workspace.",
    },
  },
};

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
  title: {
    default: "Unchi - Adult angst erotica archive",
    template: "%s - Unchi",
  },
  description:
    "Unchi is a tiny dump for adult angst erotica: BL, cucking, threesomes, and other bad ideas with feelings. Come for the mess, stay for the damage.",
  applicationName: "Unchi",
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
