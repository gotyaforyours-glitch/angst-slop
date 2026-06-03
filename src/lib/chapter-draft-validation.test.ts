import { describe, expect, it } from "vitest";
import {
  chapterDraftServerError,
  hasChapterDraftErrors,
  validateChapterDraft,
} from "./chapter-draft-validation";

describe("chapter draft validation", () => {
  it("blocks a blank new chapter before save", () => {
    const errors = validateChapterDraft({ title: "", slug: "", blocks: [] });

    expect(hasChapterDraftErrors(errors)).toBe(true);
    expect(errors).toEqual({
      title: "Enter a chapter title.",
      slug: "Enter a chapter slug.",
      content: "Add chapter text before saving.",
    });
  });

  it("rejects invalid chapter slugs with author-facing copy", () => {
    const errors = validateChapterDraft({
      title: "Hello world",
      slug: "Hello world!",
      blocks: [{ type: "paragraph", text: "Opening line." }],
    });

    expect(errors).toEqual({
      slug: "Use lowercase letters, numbers, and hyphens only.",
    });
  });

  it("maps raw Convex chapter errors to author-facing field errors", () => {
    expect(
      chapterDraftServerError(
        new Error("SLUG_CONFLICT: chapter slug already exists in this story."),
      ),
    ).toEqual({
      field: "slug",
      message: "That chapter slug is already used in this story.",
    });
    expect(
      chapterDraftServerError(new Error("SLUG_REQUIRED: chapter slug is required.")),
    ).toEqual({
      field: "slug",
      message: "Enter a chapter slug.",
    });
  });
});
