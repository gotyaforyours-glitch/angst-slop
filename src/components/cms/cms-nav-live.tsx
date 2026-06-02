"use client";

import { useQuery } from "convex/react";
import { cmsRefs } from "@/lib/cms-api";
import { CmsNav } from "./cms-nav";

export function CmsNavLive() {
  const dashboard = useQuery(cmsRefs.getDashboard, {});
  return (
    <CmsNav
      counts={{
        drafts: dashboard?.totals.drafts ?? 0,
        scheduled: dashboard?.totals.scheduled ?? 0,
      }}
    />
  );
}
