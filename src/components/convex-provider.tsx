"use client";

import { ClerkProvider, useAuth } from "@clerk/nextjs";
import {
  ConvexProvider as ConvexReactProvider,
  ConvexReactClient,
} from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { useMemo, type ReactNode } from "react";

type ConvexProviderProps = {
  children: ReactNode;
  convexUrl?: string;
  clerkPublishableKey?: string;
};

export function ConvexProvider({
  children,
  convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL,
  clerkPublishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
}: ConvexProviderProps) {
  const deploymentUrl = convexUrl?.trim();
  const publishableKey = clerkPublishableKey?.trim();

  if (!deploymentUrl) {
    return <>{children}</>;
  }

  if (!publishableKey) {
    return (
      <ConvexOnlyProvider convexUrl={deploymentUrl}>
        {children}
      </ConvexOnlyProvider>
    );
  }

  return (
    <ClerkProvider publishableKey={publishableKey}>
      <ConvexClerkProvider convexUrl={deploymentUrl}>
        {children}
      </ConvexClerkProvider>
    </ClerkProvider>
  );
}

function ConvexOnlyProvider({
  children,
  convexUrl,
}: {
  children: ReactNode;
  convexUrl: string;
}) {
  const convex = useMemo(() => new ConvexReactClient(convexUrl), [convexUrl]);

  return <ConvexReactProvider client={convex}>{children}</ConvexReactProvider>;
}

function ConvexClerkProvider({
  children,
  convexUrl,
}: {
  children: ReactNode;
  convexUrl: string;
}) {
  const convex = useMemo(() => new ConvexReactClient(convexUrl), [convexUrl]);

  return (
    <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
      {children}
    </ConvexProviderWithClerk>
  );
}

export default ConvexProvider;
