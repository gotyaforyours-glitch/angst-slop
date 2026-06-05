import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ChapterComments, SeriesComments, StoryComments } from "./story-comments";

vi.mock("./story-comment-form", () => ({
  ChapterCommentForm: ({
    storySlug,
    chapterSlug,
  }: {
    storySlug: string;
    chapterSlug: string;
  }) =>
    createElement("form", {
      "data-chapter-slug": chapterSlug,
      "data-story-slug": storySlug,
    }),
  StoryCommentForm: ({ storySlug }: { storySlug: string }) =>
    createElement("form", { "data-story-slug": storySlug }),
  SeriesCommentForm: ({ seriesSlug }: { seriesSlug: string }) =>
    createElement("form", { "data-series-slug": seriesSlug }),
}));

function readProjectFile(path: string) {
  return readFileSync(join(process.cwd(), path), "utf8");
}

describe("StoryComments", () => {
  it("renders comment cards with exact timestamps and no display name", () => {
    const html = renderToStaticMarkup(
      createElement(StoryComments, {
        storySlug: "all-the-rooms-stay-cold",
        comments: [
          {
            id: "comment-1",
            body: "The hallway stayed with me.",
            createdAt: "2026-06-04T09:12:13.000Z",
          },
        ],
      }),
    );

    expect(html).toContain("The hallway stayed with me.");
    expect(html).toContain("2026-06-04T09:12:13.000Z");
    expect(html).toContain("4 Jun 2026, 09:12:13 UTC");
    expect(html).not.toMatch(/Anonymous/i);
  });

  it("refreshes the story route after a successful post", () => {
    const source = readProjectFile("src/components/story-comment-form.tsx");

    expect(source).toContain('state.status === "success"');
    expect(source).toContain("formRef.current?.reset()");
    expect(source).toContain("router.refresh()");
  });

  it("renders spam-control fields with the public comment form", () => {
    const source = readProjectFile("src/components/story-comment-form.tsx");

    expect(source).toContain("COMMENT_RENDERED_AT_FIELD");
    expect(source).toContain("COMMENT_HONEYPOT_FIELD");
    expect(source).toContain('type="hidden"');
    expect(source).toContain('autoComplete="off"');
    expect(source).toContain('aria-hidden="true"');
  });

  it("renders chapter comments as a separate target", () => {
    const html = renderToStaticMarkup(
      createElement(ChapterComments, {
        storySlug: "all-the-rooms-stay-cold",
        chapterSlug: "the-kitchen-light",
        comments: [
          {
            id: "chapter-comment-1",
            body: "The kitchen light line stayed.",
            createdAt: "2026-06-04T10:12:13.000Z",
          },
        ],
      }),
    );

    expect(html).toContain('data-story-slug="all-the-rooms-stay-cold"');
    expect(html).toContain('data-chapter-slug="the-kitchen-light"');
    expect(html).toContain("The kitchen light line stayed.");
    expect(html).toContain("4 Jun 2026, 10:12:13 UTC");
    expect(html).not.toMatch(/Anonymous/i);
  });

  it("renders series comments as a separate target", () => {
    const html = renderToStaticMarkup(
      createElement(SeriesComments, {
        seriesSlug: "weather-in-the-house",
        comments: [
          {
            id: "series-comment-1",
            body: "This collection hangs together.",
            createdAt: "2026-06-04T11:12:13.000Z",
          },
        ],
      }),
    );

    expect(html).toContain('data-series-slug="weather-in-the-house"');
    expect(html).toContain("This collection hangs together.");
    expect(html).toContain("4 Jun 2026, 11:12:13 UTC");
    expect(html).not.toMatch(/Anonymous/i);
  });
});
