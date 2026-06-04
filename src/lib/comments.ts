export const COMMENT_BODY_MAX_LENGTH = 2_000;

export type PublicComment = {
  id: string;
  body: string;
  createdAt: string;
  editedAt?: string;
};

export type CommentValidationCode = "empty" | "too_long" | "link";

export type CommentValidationResult =
  | { ok: true; body: string }
  | { ok: false; code: CommentValidationCode; message: string };

const LINK_PATTERNS = [
  /\bhttps?:\/\//i,
  /(^|[\s([<{])\/\/[^\s]+/i,
  /(^|[\s([<{])www\./i,
  /\[[^\]\n]{1,200}\]\(\s*[^)\s]+/i,
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
  /(^|[\s([<{])(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}(?::\d{2,5})?(?:[/?#][^\s]*)?(?=$|[\s)\]}>.,!?;:])/i,
];

export function normalizeCommentBody(value: string) {
  return value
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .trim();
}

export function commentContainsLink(value: string) {
  return LINK_PATTERNS.some((pattern) => pattern.test(value));
}

export function commentValidationMessage(code: CommentValidationCode) {
  if (code === "empty") {
    return "Write a comment before posting.";
  }
  if (code === "too_long") {
    return `Keep comments to ${COMMENT_BODY_MAX_LENGTH.toLocaleString("en-US")} characters or fewer.`;
  }
  return "Comments cannot include links.";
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
  return { ok: true, body };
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
  if (message.includes("COMMENT_TARGET_NOT_FOUND")) {
    return "This story is not available for comments.";
  }
  return "Comment could not be posted. Try again in a moment.";
}
