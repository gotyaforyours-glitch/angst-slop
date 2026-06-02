"use client";

import { useConvexAuth, useQuery } from "convex/react";
import { cmsRefs } from "@/lib/cms-api";
import { CmsNav } from "./cms-nav";

export function CmsNavLive() {
  const { isAuthenticated } = useConvexAuth();
  const dashboard = useQuery(
    cmsRefs.getDashboard,
    isAuthenticated ? {} : "skip",
  );

  return (
    <CmsNav
      counts={{
        drafts: dashboard?.totals.drafts ?? 0,
        scheduled: dashboard?.totals.scheduled ?? 0,
      }}
    />
  );
}
