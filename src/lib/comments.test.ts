import { describe, expect, it } from "vitest";
import {
  COMMENT_BODY_MAX_LENGTH,
  COMMENT_MIN_SUBMIT_MS,
  normalizeCommentBody,
  validateCommentSubmission,
  validateCommentBody,
} from "./comments";

describe("comment validation", () => {
  it("normalizes plain text without changing internal line breaks", () => {
    expect(normalizeCommentBody("  First line  \r\nSecond line\n\n  ")).toBe(
      "First line\nSecond line",
    );
  });

  it("rejects empty comments", () => {
    expect(validateCommentBody(" \n\t ")).toEqual({
      ok: false,
      code: "empty",
      message: "Write a comment before posting.",
    });
  });

  it("rejects configured link shapes before storage", () => {
    const linkedBodies = [
      "Read https://example.com",
      "Read http://example.com",
      "Visit www.example.com",
      "Try [this](example.com)",
      "Mail me at reader@example.com",
      "Bare example.com still counts",
      "Shortener bit.ly/stay-cold",
      "Chat discord.gg/rooms",
      "Campus example.edu",
      "Agency example.gov",
      "Protocol-relative //example.com",
    ];

    for (const body of linkedBodies) {
      expect(validateCommentBody(body)).toMatchObject({
        ok: false,
        code: "link",
      });
    }
  });

  it("accepts plain text and caps comment length", () => {
    expect(validateCommentBody("I keep thinking about the hallway phone.")).toEqual({
      ok: true,
      body: "I keep thinking about the hallway phone.",
    });
    expect(validateCommentBody("x".repeat(COMMENT_BODY_MAX_LENGTH + 1))).toMatchObject({
      ok: false,
      code: "too_long",
    });
  });

  it("strips suspicious invisible and control characters before storage", () => {
    expect(normalizeCommentBody("Hi\u0007 there\u200B")).toBe("Hi there");
    expect(validateCommentBody("\u200B\u0007")).toMatchObject({
      ok: false,
      code: "empty",
    });
  });

  it("rejects repetitive spam patterns", () => {
    expect(validateCommentBody("aaaaaaaaaa")).toMatchObject({
      ok: false,
      code: "spam",
    });
    expect(
      validateCommentBody("echo echo echo echo echo echo echo echo"),
    ).toMatchObject({
      ok: false,
      code: "spam",
    });
  });

  it("rejects honeypot and too-fast submissions", () => {
    expect(
      validateCommentSubmission({
        body: "This looks normal.",
        honeypot: "filled",
        renderedAt: 1_000,
        submittedAt: 10_000,
      }),
    ).toMatchObject({
      ok: false,
      code: "honeypot",
    });

    expect(
      validateCommentSubmission({
        body: "This looks normal.",
        renderedAt: 10_000,
        submittedAt: 10_000 + COMMENT_MIN_SUBMIT_MS - 1,
      }),
    ).toMatchObject({
      ok: false,
      code: "too_fast",
    });
  });
});
