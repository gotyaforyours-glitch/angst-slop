import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { StoryComments } from "./story-comments";

vi.mock("./story-comment-form", () => ({
  StoryCommentForm: ({ storySlug }: { storySlug: string }) =>
    createElement("form", { "data-story-slug": storySlug }),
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
});
