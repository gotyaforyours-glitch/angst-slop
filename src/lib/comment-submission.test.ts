import type { ConvexHttpClient } from "convex/browser";
import { describe, expect, it, vi } from "vitest";
import {
  submitChapterCommentWithClient,
  submitStoryCommentWithClient,
} from "./content";

describe("story comment submission boundary", () => {
  it("posts normalized story comments through the public Convex mutation", async () => {
    const mutation = vi.fn(async () => ({
      id: "comment-1",
      createdAt: "2026-06-04T09:12:13.000Z",
    }));
    const client = { mutation } as unknown as Pick<ConvexHttpClient, "mutation">;

    const result = await submitStoryCommentWithClient(
      client,
      "all-the-rooms-stay-cold",
      "  This stayed with me.  ",
    );

    expect(result).toEqual({
      ok: true,
      id: "comment-1",
      createdAt: "2026-06-04T09:12:13.000Z",
    });
    expect(mutation).toHaveBeenCalledWith(expect.anything(), {
      storySlug: "all-the-rooms-stay-cold",
      body: "This stayed with me.",
    });
  });

  it("rejects links before calling Convex", async () => {
    const mutation = vi.fn();
    const client = { mutation } as unknown as Pick<ConvexHttpClient, "mutation">;

    const result = await submitStoryCommentWithClient(
      client,
      "all-the-rooms-stay-cold",
      "See example.com",
    );

    expect(result).toEqual({
      ok: false,
      message: "Comments cannot include links.",
    });
    expect(mutation).not.toHaveBeenCalled();
  });

  it("posts normalized chapter comments to a separate chapter mutation", async () => {
    const mutation = vi.fn(async () => ({
      id: "chapter-comment-1",
      createdAt: "2026-06-04T09:12:13.000Z",
    }));
    const client = { mutation } as unknown as Pick<ConvexHttpClient, "mutation">;

    const result = await submitChapterCommentWithClient(
      client,
      "all-the-rooms-stay-cold",
      "the-kitchen-light",
      "  This chapter hurt quietly.  ",
    );

    expect(result).toEqual({
      ok: true,
      id: "chapter-comment-1",
      createdAt: "2026-06-04T09:12:13.000Z",
    });
    expect(mutation).toHaveBeenCalledWith(expect.anything(), {
      storySlug: "all-the-rooms-stay-cold",
      chapterSlug: "the-kitchen-light",
      body: "This chapter hurt quietly.",
    });
  });
});
