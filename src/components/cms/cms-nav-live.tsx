"use client";

import { useConvexAuth, useQuery } from "convex/react";
import { cmsRefs } from "@/lib/cms-api";
import { CmsNav } from "./cms-nav";

export function CmsNavLive() {
  const { isAuthenticated } = useConvexAuth();
  const counts = useQuery(
    cmsRefs.getNavCounts,
    isAuthenticated ? {} : "skip",
  );

  return (
    <CmsNav
      counts={{
        comments: counts?.comments ?? 0,
        drafts: counts?.drafts ?? 0,
        scheduled: counts?.scheduled ?? 0,
      }}
    />
  );
}
