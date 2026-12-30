import { describe, expect, it } from "vitest";
import { adminStoryHref, oneShotChapter, readingHref } from "./one-shot";

const one = { slug: "found-it", oneShot: true, chapters: [{ slug: "text" }] };

describe("one-shots", () => {
  it("reads at the story address", () => {
    expect(oneShotChapter(one)?.slug).toBe("text");
    expect(readingHref(one, "text")).toBe("/stories/found-it");
    expect(adminStoryHref(one)).toBe("/admin/stories/found-it/chapters/text");
  });

  it("keeps the list for unmarked single-chapter stories", () => {
    const ongoing = { ...one, oneShot: false };
    expect(oneShotChapter(ongoing)).toBeUndefined();
    expect(readingHref(ongoing, "text")).toBe("/stories/found-it/chapters/text");
    expect(adminStoryHref(ongoing)).toBe("/admin/stories/found-it");
  });

  it("brings the list back when a one-shot has zero or several chapters", () => {
    expect(oneShotChapter({ ...one, chapters: [] })).toBeUndefined();
    expect(oneShotChapter({ ...one, chapters: [{ slug: "a" }, { slug: "b" }] })).toBeUndefined();
  });
});
