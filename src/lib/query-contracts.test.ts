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
});
