"use client";

import { useActionState, useEffect, useId, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  submitChapterCommentAction,
  submitSeriesCommentAction,
  submitStoryCommentAction,
  type StoryCommentFormState,
} from "@/lib/comment-actions";
import {
  COMMENT_BODY_MAX_LENGTH,
  COMMENT_HONEYPOT_FIELD,
  COMMENT_RENDERED_AT_FIELD,
} from "@/lib/comments";

type StoryCommentFormProps = {
  storySlug: string;
};

type SeriesCommentFormProps = {
  seriesSlug: string;
};

type ChapterCommentFormProps = {
  storySlug: string;
  chapterSlug: string;
};

type CommentFormProps =
  | ({ targetType: "series" } & SeriesCommentFormProps)
  | ({ targetType: "story" } & StoryCommentFormProps)
  | ({ targetType: "chapter" } & ChapterCommentFormProps);

const initialStoryCommentFormState: StoryCommentFormState = {
  status: "idle",
};

export function StoryCommentForm({ storySlug }: StoryCommentFormProps) {
  return <CommentForm targetType="story" storySlug={storySlug} />;
}

export function SeriesCommentForm({ seriesSlug }: SeriesCommentFormProps) {
  return <CommentForm targetType="series" seriesSlug={seriesSlug} />;
}

export function ChapterCommentForm({
  storySlug,
  chapterSlug,
}: ChapterCommentFormProps) {
  return (
    <CommentForm
      targetType="chapter"
      storySlug={storySlug}
      chapterSlug={chapterSlug}
    />
  );
}

function CommentForm(props: CommentFormProps) {
  const router = useRouter();
  const action =
    props.targetType === "series"
      ? submitSeriesCommentAction.bind(null, props.seriesSlug)
      : props.targetType === "story"
        ? submitStoryCommentAction.bind(null, props.storySlug)
        : submitChapterCommentAction.bind(
            null,
            props.storySlug,
            props.chapterSlug,
          );
  const placeholder =
    props.targetType === "series"
      ? "Share a thought on this series."
      : props.targetType === "chapter"
        ? "Share a thought on this chapter."
        : "Share a thought on this story.";
  const [state, formAction, isPending] = useActionState(
    action,
    initialStoryCommentFormState,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const renderedAtRef = useRef<HTMLInputElement>(null);

  const baseId = useId();
  const fieldId = `${baseId}-body`;
  const helpId = `${baseId}-help`;
  const errorId = `${baseId}-error`;

  const isError = state.status === "error";
  const isSuccess = state.status === "success";

  useEffect(() => {
    if (state.status === "success") {
      formRef.current?.reset();
      textareaRef.current?.focus();
      router.refresh();
    }
  }, [router, state]);

  useEffect(() => {
    if (renderedAtRef.current) {
      renderedAtRef.current.value = Date.now().toString();
    }
  }, []);

  return (
    <form ref={formRef} className="comment-form" action={formAction}>
      <input
        type="hidden"
        ref={renderedAtRef}
        name={COMMENT_RENDERED_AT_FIELD}
      />
      <input
        type="text"
        name={COMMENT_HONEYPOT_FIELD}
        className="sr-only"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
      />
      <div className="comment-field">
        <label className="comment-label" htmlFor={fieldId}>
          Leave a comment
        </label>
        <textarea
          id={fieldId}
          ref={textareaRef}
          name="body"
          className={`comment-input${isError ? " is-error" : ""}`}
          rows={4}
          maxLength={COMMENT_BODY_MAX_LENGTH}
          required
          placeholder={placeholder}
          aria-invalid={isError || undefined}
          aria-describedby={isError ? `${helpId} ${errorId}` : helpId}
          disabled={isPending}
        />
        <div className="comment-help-row">
          <p id={helpId} className="comment-help">
            No account or name needed. Plain text; links are not allowed.
          </p>
          <span className="comment-count" aria-hidden="true">
            {COMMENT_BODY_MAX_LENGTH.toLocaleString("en-US")} max
          </span>
        </div>
        {isError ? (
          <p id={errorId} className="comment-error" role="alert">
            {state.message}
          </p>
        ) : null}
      </div>

      <div className="comment-form-foot">
        <button
          type="submit"
          className="button button-primary"
          disabled={isPending}
        >
          {isPending ? "Posting..." : "Post comment"}
        </button>
        <p className="comment-success" role="status" aria-live="polite">
          {isSuccess ? state.message : ""}
        </p>
      </div>
    </form>
  );
}
