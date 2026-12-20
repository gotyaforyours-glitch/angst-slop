"use client";

import { createContext, useContext } from "react";
import type { CmsDashboard } from "@/lib/cms-types";
import type { SerializedChapterBlock } from "@/lib/chapter-serialization";

/**
 * Optional static data source for the workspace. Production never provides it,
 * so every view reads live Convex data; a local design harness can wrap the
 * workspace in this provider to render real layouts without signing in.
 */
export type CmsPreviewValue = {
  dashboard: CmsDashboard;
  chapterBlocks?: { blocks: SerializedChapterBlock[] } | null;
  stats?: { day: string; key: string; count: number }[];
};

export const CmsPreviewContext = createContext<CmsPreviewValue | null>(null);

export function useCmsPreview() {
  return useContext(CmsPreviewContext);
}
