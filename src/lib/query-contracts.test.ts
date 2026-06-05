import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function readProjectFile(path: string) {
  return readFileSync(join(process.cwd(), path), "utf8");
}

function section(source: string, start: string, end: string) {
  const startIndex = source.indexOf(start);
  const endIndex = source.indexOf(end, startIndex + start.length);
  expect(startIndex).toBeGreaterThanOrEqual(0);
  expect(endIndex).toBeGreaterThan(startIndex);
  return source.slice(startIndex, endIndex);
}

describe("query split contracts", () => {
  it("keeps CMS nav counts off the full dashboard query", () => {
    const source = readProjectFile("src/components/cms/cms-nav-live.tsx");

    expect(source).toContain("cmsRefs.getNavCounts");
    expect(source).not.toContain("cmsRefs.getDashboard");
  });

  it("keeps CMS dashboard data free of chapter block collection", () => {
    const source = readProjectFile("convex/cms.ts");
    const dashboard = section(
      source,
      "export const getDashboard",
      "export const getNavCounts",
    );

    expect(dashboard).not.toContain('"chapterBlocks"');
  });

  it("fetches chapter blocks only through chapter-scoped index queries", () => {
    const cmsSource = readProjectFile("convex/cms.ts");
    const publicSource = readProjectFile("convex/public.ts");
    const editorBlocks = section(
      cmsSource,
      "export const getChapterBlocks",
      "export const upsertSeries",
    );
    const publicReader = section(
      publicSource,
      "export const getReader",
      "async function buildArchive",
    );

    expect(editorBlocks).toContain('withIndex("by_chapter_order"');
    expect(publicReader).toContain('withIndex("by_chapter_order"');
    expect(publicReader).not.toContain('.query("chapterBlocks").collect()');
  });

  it("keeps public story comments story-scoped and visible-only", () => {
    const schemaSource = readProjectFile("convex/schema.ts");
    const publicSource = readProjectFile("convex/public.ts");
    const commentsQuery = section(
      publicSource,
      "export const getStoryComments",
      "export const submitStoryComment",
    );

    expect(schemaSource).toContain("comments: defineTable");
    expect(schemaSource).toContain('"by_story_status_created"');
    expect(commentsQuery).toContain('"comments"');
    expect(commentsQuery).toContain("getPublicStoryDoc");
    expect(commentsQuery).toContain('stringField(comment, "status") === "visible"');
    expect(commentsQuery).toContain('stringField(comment, "targetType") === "story"');
    expect(publicSource).toContain("readableStoryStatus");
  });

  it("keeps public series comments series-scoped and visible-only", () => {
    const schemaSource = readProjectFile("convex/schema.ts");
    const publicSource = readProjectFile("convex/public.ts");
    const commentsQuery = section(
      publicSource,
      "export const getSeriesComments",
      "export const submitSeriesComment",
    );
    const commentsMutation = section(
      publicSource,
      "export const submitSeriesComment",
      "export const submitStoryComment",
    );

    expect(schemaSource).toContain('v.literal("series")');
    expect(schemaSource).toContain("seriesId: v.optional(v.id(\"series\"))");
    expect(schemaSource).toContain('"by_series_status_created"');
    expect(commentsQuery).toContain('"comments"');
    expect(commentsQuery).toContain("getPublicSeriesDoc");
    expect(commentsQuery).toContain('stringField(comment, "status") === "visible"');
    expect(commentsQuery).toContain('stringField(comment, "targetType") === "series"');
    expect(commentsMutation).toContain("assertCommentTargetGuards");
    expect(commentsMutation).toContain('targetType: "series"');
    expect(commentsMutation).toContain("seriesId:");
  });

  it("keeps public chapter comments chapter-scoped and outside prose progress", () => {
    const publicSource = readProjectFile("convex/public.ts");
    const readerPageSource = readProjectFile(
      "src/app/(site)/stories/[storySlug]/chapters/[chapterSlug]/page.tsx",
    );
    const proseSource = readProjectFile("src/components/chapter-prose.tsx");

    expect(publicSource).toContain("visibleChapterComments");
    expect(publicSource).toContain('"by_chapter_status_created"');
    expect(publicSource).toContain('stringField(comment, "targetType") === "chapter"');
    expect(publicSource).toContain("getPublicChapterDocs");
    expect(readerPageSource.indexOf("<ChapterProse")).toBeLessThan(
      readerPageSource.indexOf("<ChapterComments"),
    );
    expect(readerPageSource.indexOf("<nav")).toBeLessThan(
      readerPageSource.indexOf("<ChapterComments"),
    );
    expect(proseSource).toContain("data-reader-progress-target");
    expect(readerPageSource).not.toContain("data-reader-progress-target");
  });

  it("routes admin comment moderation through the protected CMS workspace", () => {
    const navSource = readProjectFile("src/components/cms/cms-nav.tsx");
    const liveNavSource = readProjectFile("src/components/cms/cms-nav-live.tsx");
    const pageSource = readProjectFile("src/app/admin/comments/page.tsx");
    const workspaceSource = readProjectFile("src/components/cms/cms-workspace.tsx");

    expect(pageSource).toContain('<CmsWorkspace view="comments"');
    expect(navSource).toContain('href: "/admin/comments"');
    expect(navSource).toContain('countKey: "comments"');
    expect(liveNavSource).toContain("comments: counts?.comments ?? 0");
    expect(workspaceSource).toContain('type CommentFilter = "needs-review" | "visible" | "hidden" | "deleted"');
    expect(workspaceSource).toContain('"needs-review": "Needs review"');
    expect(workspaceSource).toContain("COMMENT_FILTER_LABELS");
    expect(workspaceSource).toContain("comment.status === \"visible\" && !comment.reviewed");
    expect(workspaceSource).toContain("commentTargetHref");
    expect(workspaceSource).toContain('"Series thread"');
  });

  it("keeps every moderation action auditable and tied to public visibility", () => {
    const cmsSource = readProjectFile("convex/cms.ts");
    const publicSource = readProjectFile("convex/public.ts");
    const workspaceSource = readProjectFile("src/components/cms/cms-workspace.tsx");
    const reviewed = section(
      cmsSource,
      "export const markCommentReviewed",
      "export const updateComment",
    );
    const update = section(
      cmsSource,
      "export const updateComment",
      "export const setCommentStatus",
    );
    const status = section(
      cmsSource,
      "export const setCommentStatus",
      "export const getChapterBlocks",
    );

    expect(reviewed).toContain("reviewed: true");
    expect(reviewed).toContain("updatedAt: Date.now()");
    expect(reviewed).not.toContain("status:");
    expect(update).toContain("validateCommentBody");
    expect(update).toContain("editedAt: now");
    expect(status).toContain('v.literal("visible")');
    expect(status).toContain('v.literal("hidden")');
    expect(status).toContain('v.literal("deleted")');
    expect(status).toContain("patch.hiddenAt = now");
    expect(status).toContain("patch.deletedAt = now");
    expect(publicSource).toContain('stringField(comment, "status") === "visible"');
    expect(workspaceSource).toContain('onStatus("hidden")');
    expect(workspaceSource).toContain('onStatus("visible")');
    expect(workspaceSource).toContain('onStatus("deleted")');
    expect(workspaceSource).toContain("<span>Edited</span>");
  });

  it("keeps anonymous comment spam controls at the form, action, and storage boundary", () => {
    const schemaSource = readProjectFile("convex/schema.ts");
    const publicSource = readProjectFile("convex/public.ts");
    const actionSource = readProjectFile("src/lib/comment-actions.ts");
    const formSource = readProjectFile("src/components/story-comment-form.tsx");

    expect(schemaSource).toContain("sourceHash: v.optional(v.string())");
    expect(schemaSource).toContain('"by_source_created"');
    expect(schemaSource).toContain("commentSourceAttempts: defineTable");
    expect(schemaSource).toContain('"by_source"');
    expect(publicSource).toContain("export const reportRejectedCommentAttempt");
    expect(publicSource).toContain("assertCommentSourceOpen");
    expect(publicSource).toContain("assertCommentTargetGuards");
    expect(publicSource).toContain("COMMENT_SOURCE_COOLDOWN_MS");
    expect(publicSource).toContain("COMMENT_TARGET_COOLDOWN_MS");
    expect(publicSource).toContain("COMMENT_REJECT_BLOCK_THRESHOLD");
    expect(publicSource).toContain("COMMENT_DUPLICATE");
    expect(publicSource).toContain("COMMENT_SOURCE_BLOCKED");
    expect(actionSource).toContain('requestHeaders.get("cf-connecting-ip")');
    expect(actionSource).toContain('requestHeaders.get("x-real-ip")');
    expect(actionSource).toContain('requestHeaders.get("x-forwarded-for")');
    expect(actionSource).toContain('requestHeaders.get("user-agent")');
    expect(actionSource).toContain("hashCommentSource");
    expect(formSource).toContain("COMMENT_RENDERED_AT_FIELD");
    expect(formSource).toContain("COMMENT_HONEYPOT_FIELD");
  });
});
