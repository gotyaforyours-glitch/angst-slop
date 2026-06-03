import {
  chapterBlockText,
  type SerializedChapterBlock,
} from "./chapter-serialization";

export type ChapterDraftValidationInput = {
  title: string;
  slug: string;
  blocks: SerializedChapterBlock[];
};

export type ChapterDraftValidationErrors = Partial<
  Record<"title" | "slug" | "content", string>
>;

export type ChapterDraftServerError = {
  field?: keyof ChapterDraftValidationErrors;
  message: string;
};

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function validateChapterDraft({
  title,
  slug,
  blocks,
}: ChapterDraftValidationInput): ChapterDraftValidationErrors {
  const errors: ChapterDraftValidationErrors = {};
  const cleanTitle = title.trim();
  const cleanSlug = slug.trim();

  if (!cleanTitle) {
    errors.title = "Enter a chapter title.";
  }
  if (!cleanSlug) {
    errors.slug = "Enter a chapter slug.";
  } else if (!SLUG_PATTERN.test(cleanSlug)) {
    errors.slug = "Use lowercase letters, numbers, and hyphens only.";
  }
  if (!hasChapterText(blocks)) {
    errors.content = "Add chapter text before saving.";
  }

  return errors;
}

export function hasChapterDraftErrors(errors: ChapterDraftValidationErrors) {
  return Object.values(errors).some(Boolean);
}

export function chapterDraftServerError(error: unknown): ChapterDraftServerError {
  const raw = error instanceof Error ? error.message : String(error ?? "");
  if (raw.includes("SLUG_CONFLICT")) {
    return {
      field: "slug",
      message: "That chapter slug is already used in this story.",
    };
  }
  if (raw.includes("SLUG_REQUIRED")) {
    return { field: "slug", message: "Enter a chapter slug." };
  }
  if (raw.includes("TITLE_REQUIRED")) {
    return { field: "title", message: "Enter a chapter title." };
  }
  if (raw.includes("STORY_NOT_FOUND")) {
    return { message: "The story for this chapter is no longer available." };
  }
  if (raw.includes("INVALID_SCHEDULE_TIME")) {
    return { message: "Choose a time in the future." };
  }
  if (raw.includes("PUBLISHED_CHAPTER")) {
    return {
      message:
        "This chapter is already published. Use an explicit republish flow before changing its public status.",
    };
  }
  return { message: "Save failed. Try again." };
}

function hasChapterText(blocks: SerializedChapterBlock[]) {
  return blocks.some((block) => chapterBlockText(block).trim().length > 0);
}
