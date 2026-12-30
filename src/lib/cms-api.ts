import { makeFunctionReference } from "convex/server";
import type { FunctionReference } from "convex/server";
import type { CmsCommentStatus, CmsDashboard } from "./cms-types";
import type { SerializedChapterBlock } from "./chapter-serialization";

type EmptyArgs = Record<string, never>;

export type SeriesSaveArgs = {
  id?: string;
  title: string;
  slug: string;
  summary?: string;
  authorNote?: string;
  status: "draft" | "published" | "hidden" | "archived";
};

export type TagSaveArgs = {
  id?: string;
  kind: "genre" | "trope" | "warning";
  name: string;
  slug: string;
  description?: string;
  authorNote?: string;
};

export type StorySaveArgs = {
  id?: string;
  title: string;
  slug: string;
  subtitle?: string;
  synopsis: string;
  authorNote?: string;
  status: "draft" | "ongoing" | "completed" | "hidden" | "archived";
  seriesSlug?: string;
  featured: boolean;
  oneShot?: boolean;
  tagSlugs: string[];
  warningSlugs: string[];
  coverAssetId?: string;
  removeCover?: boolean;
  visionAssetId?: string;
  removeVision?: boolean;
};

export type ChapterSaveArgs = {
  id?: string;
  storySlug: string;
  title: string;
  slug: string;
  summary?: string;
  songUrl?: string;
  songLabel?: string;
  photoAssetIds?: string[];
  blocks: SerializedChapterBlock[];
  wordCount: number;
};

export type SocialAccountSaveArgs = {
  id?: string;
  platform: string;
  label: string;
  url: string;
  handle?: string;
  visible: boolean;
  sortOrder?: number;
};

export type CommentUpdateArgs = {
  id: string;
  body: string;
};

export const cmsRefs = {
  getDashboard: makeFunctionReference<"query", EmptyArgs, CmsDashboard>(
    "cms:getDashboard",
  ),
  getNavCounts: makeFunctionReference<
    "query",
    EmptyArgs,
    { drafts: number; scheduled: number; comments: number }
  >("cms:getNavCounts"),
  getChapterBlocks: makeFunctionReference<
    "query",
    { storySlug: string; chapterSlug: string },
    { blocks: SerializedChapterBlock[] } | null
  >("cms:getChapterBlocks"),
  upsertSeries: makeFunctionReference<"mutation", SeriesSaveArgs, { id: string; slug: string }>(
    "cms:upsertSeries",
  ),
  upsertTag: makeFunctionReference<"mutation", TagSaveArgs, { id: string; slug: string }>(
    "cms:upsertTag",
  ),
  generateCoverUploadUrl: makeFunctionReference<"mutation", EmptyArgs, string>(
    "cms:generateCoverUploadUrl",
  ),
  registerCoverAsset: makeFunctionReference<
    "mutation",
    {
      storageId: string;
      fileName?: string;
      contentType?: string;
      altText?: string;
    },
    { id: string; url?: string }
  >("cms:registerCoverAsset"),
  upsertStory: makeFunctionReference<"mutation", StorySaveArgs, { id: string; slug: string }>(
    "cms:upsertStory",
  ),
  upsertChapterDraft: makeFunctionReference<
    "mutation",
    ChapterSaveArgs,
    { id: string; slug: string }
  >("cms:upsertChapterDraft"),
  reorderChapters: makeFunctionReference<
    "mutation",
    { storySlug: string; chapterIds: string[] },
    { ok: true }
  >("cms:reorderChapters"),
  publishChapterNow: makeFunctionReference<
    "mutation",
    { chapterId: string },
    { ok: true }
  >("cms:publishChapterNow"),
  scheduleChapter: makeFunctionReference<
    "mutation",
    { chapterId: string; scheduledFor: number },
    { ok: true; scheduledPublishId: string }
  >("cms:scheduleChapter"),
  upsertSocialAccount: makeFunctionReference<
    "mutation",
    SocialAccountSaveArgs,
    { id: string }
  >("cms:upsertSocialAccount"),
  upsertBulletinPost: makeFunctionReference<
    "mutation",
    { id?: string; title?: string; body: string; pinned: boolean; visible: boolean },
    { id: string }
  >("cms:upsertBulletinPost"),
  deleteBulletinPost: makeFunctionReference<"mutation", { id: string }, { ok: true }>(
    "cms:deleteBulletinPost",
  ),
  deleteChapter: makeFunctionReference<"mutation", { chapterId: string }, { ok: true }>(
    "cms:deleteChapter",
  ),
  deleteStory: makeFunctionReference<"mutation", { storyId: string }, { ok: true }>(
    "cms:deleteStory",
  ),
  deleteSeries: makeFunctionReference<"mutation", { seriesId: string }, { ok: true }>(
    "cms:deleteSeries",
  ),
  deleteSocialAccount: makeFunctionReference<
    "mutation",
    { id: string },
    { ok: true }
  >("cms:deleteSocialAccount"),
  markCommentReviewed: makeFunctionReference<
    "mutation",
    { id: string },
    { ok: true }
  >("cms:markCommentReviewed"),
  updateComment: makeFunctionReference<
    "mutation",
    CommentUpdateArgs,
    { ok: true }
  >("cms:updateComment"),
  setCommentStatus: makeFunctionReference<
    "mutation",
    { id: string; status: CmsCommentStatus },
    { ok: true }
  >("cms:setCommentStatus"),
} satisfies Record<string, FunctionReference<"query" | "mutation">>;
