export const COMMENT_BODY_MAX_LENGTH = 2_000;
export const COMMENT_MIN_SUBMIT_MS = 3_000;
export const COMMENT_SOURCE_COOLDOWN_MS = 30_000;
export const COMMENT_TARGET_COOLDOWN_MS = 90_000;
export const COMMENT_REJECT_WINDOW_MS = 15 * 60_000;
export const COMMENT_REJECT_BLOCK_MS = 15 * 60_000;
export const COMMENT_REJECT_BLOCK_THRESHOLD = 3;
export const COMMENT_HONEYPOT_FIELD = "commentWebsite";
export const COMMENT_RENDERED_AT_FIELD = "commentRenderedAt";

export type PublicComment = {
  id: string;
  body: string;
  createdAt: string;
  editedAt?: string;
};

export type CommentValidationCode = "empty" | "too_long" | "link" | "spam";
export type CommentSubmissionValidationCode =
  | CommentValidationCode
  | "honeypot"
  | "too_fast";

export type CommentValidationResult =
  | { ok: true; body: string }
  | { ok: false; code: CommentValidationCode; message: string };

export type CommentSubmissionMeta = {
  sourceHash?: string;
  renderedAt?: number;
  honeypot?: string;
};

export type CommentSubmissionValidationResult =
  | { ok: true; body: string }
  | { ok: false; code: CommentSubmissionValidationCode; message: string };

const LINK_PATTERNS = [
  /\bhttps?:\/\//i,
  /(^|[\s([<{])\/\/[^\s]+/i,
  /(^|[\s([<{])www\./i,
  /\[[^\]\n]{1,200}\]\(\s*[^)\s]+/i,
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
  /(^|[\s([<{])(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}(?::\d{2,5})?(?:[/?#][^\s]*)?(?=$|[\s)\]}>.,!?;:])/i,
];

const CONTROL_OR_INVISIBLE_PATTERN =
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;
const REPEATED_CHARACTER_PATTERN = /([^\s])\1{9,}/u;

export function normalizeCommentBody(value: string) {
  return value
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(CONTROL_OR_INVISIBLE_PATTERN, "")
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .trim();
}

export function commentContainsLink(value: string) {
  return LINK_PATTERNS.some((pattern) => pattern.test(value));
}

export function commentLooksRepetitive(value: string) {
  if (REPEATED_CHARACTER_PATTERN.test(value)) {
    return true;
  }
  const words = value.toLocaleLowerCase("en-US").match(/[\p{L}\p{N}]{2,}/gu) ?? [];
  let previous = "";
  let streak = 0;
  for (const word of words) {
    if (word === previous) {
      streak += 1;
    } else {
      previous = word;
      streak = 1;
    }
    if (streak >= 8) {
      return true;
    }
  }
  return false;
}

export function commentValidationMessage(
  code:
    | CommentSubmissionValidationCode
    | "duplicate"
    | "source_cooldown"
    | "target_cooldown"
    | "blocked",
) {
  if (code === "empty") {
    return "Write a comment before posting.";
  }
  if (code === "too_long") {
    return `Keep comments to ${COMMENT_BODY_MAX_LENGTH.toLocaleString("en-US")} characters or fewer.`;
  }
  if (code === "link") {
    return "Comments cannot include links.";
  }
  if (code === "spam") {
    return "Comment looks too repetitive. Rewrite it in plain text.";
  }
  if (code === "too_fast") {
    return "Wait a few seconds before posting.";
  }
  if (code === "duplicate") {
    return "That comment was already posted here.";
  }
  if (code === "source_cooldown" || code === "target_cooldown" || code === "blocked") {
    return "Please wait before posting another comment.";
  }
  return "Comment could not be posted. Try again in a moment.";
}

export function validateCommentBody(value: string): CommentValidationResult {
  const body = normalizeCommentBody(value);
  if (!body) {
    return { ok: false, code: "empty", message: commentValidationMessage("empty") };
  }
  if (body.length > COMMENT_BODY_MAX_LENGTH) {
    return {
      ok: false,
      code: "too_long",
      message: commentValidationMessage("too_long"),
    };
  }
  if (commentContainsLink(body)) {
    return { ok: false, code: "link", message: commentValidationMessage("link") };
  }
  if (commentLooksRepetitive(body)) {
    return { ok: false, code: "spam", message: commentValidationMessage("spam") };
  }
  return { ok: true, body };
}

export function validateCommentSubmission({
  body,
  honeypot,
  renderedAt,
  submittedAt = Date.now(),
}: {
  body: string;
  honeypot?: string;
  renderedAt?: number;
  submittedAt?: number;
}): CommentSubmissionValidationResult {
  if (honeypot?.trim()) {
    return {
      ok: false,
      code: "honeypot",
      message: commentValidationMessage("honeypot"),
    };
  }
  const bodyValidation = validateCommentBody(body);
  if (!bodyValidation.ok) {
    return bodyValidation;
  }
  if (
    typeof renderedAt === "number" &&
    Number.isFinite(renderedAt) &&
    submittedAt - renderedAt < COMMENT_MIN_SUBMIT_MS
  ) {
    return {
      ok: false,
      code: "too_fast",
      message: commentValidationMessage("too_fast"),
    };
  }
  return bodyValidation;
}

export function publicCommentErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  if (message.includes("COMMENT_BODY_EMPTY")) {
    return commentValidationMessage("empty");
  }
  if (message.includes("COMMENT_BODY_TOO_LONG")) {
    return commentValidationMessage("too_long");
  }
  if (message.includes("COMMENT_LINK_FORBIDDEN")) {
    return commentValidationMessage("link");
  }
  if (message.includes("COMMENT_SPAM_PATTERN")) {
    return commentValidationMessage("spam");
  }
  if (message.includes("COMMENT_HONEYPOT")) {
    return commentValidationMessage("honeypot");
  }
  if (message.includes("COMMENT_TOO_FAST")) {
    return commentValidationMessage("too_fast");
  }
  if (message.includes("COMMENT_DUPLICATE")) {
    return commentValidationMessage("duplicate");
  }
  if (message.includes("COMMENT_SOURCE_COOLDOWN")) {
    return commentValidationMessage("source_cooldown");
  }
  if (message.includes("COMMENT_TARGET_COOLDOWN")) {
    return commentValidationMessage("target_cooldown");
  }
  if (message.includes("COMMENT_SOURCE_BLOCKED")) {
    return commentValidationMessage("blocked");
  }
  if (message.includes("COMMENT_TARGET_NOT_FOUND")) {
    return "This thread is not available for comments.";
  }
  return "Comment could not be posted. Try again in a moment.";
}
