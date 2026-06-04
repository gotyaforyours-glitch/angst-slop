import { describe, expect, it } from "vitest";
import {
  COMMENT_BODY_MAX_LENGTH,
  normalizeCommentBody,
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
});
