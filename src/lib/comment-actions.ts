"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import {
  submitChapterComment,
  submitSeriesComment,
  submitStoryComment,
} from "./content";
import {
  COMMENT_HONEYPOT_FIELD,
  COMMENT_RENDERED_AT_FIELD,
  type CommentSubmissionMeta,
} from "./comments";
import { firstForwardedAddress, hashCommentSource } from "./comment-source";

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
  const meta = await commentSubmissionMeta(formData);
  const result = await submitStoryComment(storySlug, body, meta);

  if (!result.ok) {
    return { status: "error", message: result.message, body };
  }

  revalidatePath(`/stories/${storySlug}`);
  return { status: "success", message: "Comment posted." };
}

export async function submitSeriesCommentAction(
  seriesSlug: string,
  _previous: StoryCommentFormState,
  formData: FormData,
): Promise<StoryCommentFormState> {
  const bodyValue = formData.get("body");
  const body = typeof bodyValue === "string" ? bodyValue : "";
  const meta = await commentSubmissionMeta(formData);
  const result = await submitSeriesComment(seriesSlug, body, meta);

  if (!result.ok) {
    return { status: "error", message: result.message, body };
  }

  revalidatePath(`/series/${seriesSlug}`);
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
  const meta = await commentSubmissionMeta(formData);
  const result = await submitChapterComment(storySlug, chapterSlug, body, meta);

  if (!result.ok) {
    return { status: "error", message: result.message, body };
  }

  revalidatePath(`/stories/${storySlug}/chapters/${chapterSlug}`);
  return { status: "success", message: "Comment posted." };
}

async function commentSubmissionMeta(
  formData: FormData,
): Promise<CommentSubmissionMeta> {
  const requestHeaders = await headers();
  const forwardedAddress =
    firstForwardedAddress(requestHeaders.get("cf-connecting-ip")) ||
    firstForwardedAddress(requestHeaders.get("x-real-ip")) ||
    firstForwardedAddress(requestHeaders.get("x-forwarded-for"));
  const userAgent = requestHeaders.get("user-agent");
  const renderedAtValue = formData.get(COMMENT_RENDERED_AT_FIELD);
  const honeypotValue = formData.get(COMMENT_HONEYPOT_FIELD);
  const renderedAt =
    typeof renderedAtValue === "string" ? Number.parseInt(renderedAtValue, 10) : NaN;
  const fallbackRenderedAt = Date.now();

  return {
    sourceHash: hashCommentSource({ address: forwardedAddress, userAgent }),
    renderedAt: Number.isFinite(renderedAt) ? renderedAt : fallbackRenderedAt,
    honeypot: typeof honeypotValue === "string" ? honeypotValue : undefined,
  };
}
