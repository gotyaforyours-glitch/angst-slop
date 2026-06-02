"use client";

import { useAuth } from "@clerk/nextjs";
import {
  ConvexProvider as ConvexReactProvider,
  ConvexReactClient,
  ConvexProviderWithAuth,
} from "convex/react";
import { useCallback, useMemo, type ReactNode } from "react";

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
    <ConvexClerkProvider convexUrl={deploymentUrl}>
      {children}
    </ConvexClerkProvider>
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
    <ConvexProviderWithAuth client={convex} useAuth={useServerConvexAuth}>
      {children}
    </ConvexProviderWithAuth>
  );
}

function useServerConvexAuth() {
  const { isLoaded, isSignedIn, sessionId } = useAuth();
  const fetchAccessToken = useCallback(async () => {
    if (!sessionId) {
      return null;
    }

    for (let attempt = 0; attempt < 5; attempt += 1) {
      if (attempt > 0) {
        await waitForTokenRetry(attempt);
      }

      const response = await fetch("/api/admin/convex-token", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
      });

      if (response.status === 404) {
        return null;
      }

      if (!response.ok) {
        continue;
      }

      const data = (await response.json()) as { token?: string };
      if (data.token) {
        return data.token;
      }
    }

    return null;
  }, [sessionId]);

  return useMemo(
    () => ({
      isLoading: !isLoaded,
      isAuthenticated: isSignedIn ?? false,
      fetchAccessToken,
    }),
    [fetchAccessToken, isLoaded, isSignedIn],
  );
}

function waitForTokenRetry(attempt: number) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, attempt * 500);
  });
}

export default ConvexProvider;
