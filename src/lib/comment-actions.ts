"use server";

import { revalidatePath } from "next/cache";
import { submitChapterComment, submitStoryComment } from "./content";

export type StoryCommentFormState =
  | { status: "idle"; message?: string; body?: string }
  | { status: "success"; message: string; body?: string }
  | { status: "error"; message: string; body?: string };

export async function submitStoryCommentAction(
  storySlug: string,
  _previous: StoryCommentFormState,
  formData: FormData,
): Promise<StoryCommentFormState> {
  const bodyValue = formData.get("body");
  const body = typeof bodyValue === "string" ? bodyValue : "";
  const result = await submitStoryComment(storySlug, body);

  if (!result.ok) {
    return { status: "error", message: result.message, body };
  }

  revalidatePath(`/stories/${storySlug}`);
  return { status: "success", message: "Comment posted." };
}

export async function submitChapterCommentAction(
  storySlug: string,
  chapterSlug: string,
  _previous: StoryCommentFormState,
  formData: FormData,
): Promise<StoryCommentFormState> {
  const bodyValue = formData.get("body");
  const body = typeof bodyValue === "string" ? bodyValue : "";
  const result = await submitChapterComment(storySlug, chapterSlug, body);

  if (!result.ok) {
    return { status: "error", message: result.message, body };
  }

  revalidatePath(`/stories/${storySlug}/chapters/${chapterSlug}`);
  return { status: "success", message: "Comment posted." };
}
