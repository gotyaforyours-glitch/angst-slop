import { describe, expect, it } from "vitest";
import {
  applyChapterOrder,
  assertCanPublishNow,
  assertCanScheduleChapter,
  canUseStandardPublishingActions,
  isScheduleTimeValid,
  publicChapters,
  publishScheduledChapter,
} from "./cms-rules";

describe("cms rules", () => {
  const chapters = [
    { id: "draft", sortOrder: 1, status: "draft" as const },
    { id: "published-a", sortOrder: 2, status: "published" as const },
    { id: "scheduled", sortOrder: 3, status: "scheduled" as const },
    { id: "published-b", sortOrder: 4, status: "published" as const },
  ];

  it("rewrites complete chapter order without publishing drafts", () => {
    const ordered = applyChapterOrder(chapters, [
      "published-b",
      "draft",
      "scheduled",
      "published-a",
    ]);

    expect(ordered.map((chapter) => [chapter.id, chapter.sortOrder])).toEqual([
      ["published-b", 1],
      ["draft", 2],
      ["scheduled", 3],
      ["published-a", 4],
    ]);
    expect(ordered.find((chapter) => chapter.id === "draft")?.status).toBe("draft");
  });

  it("rejects duplicate chapter IDs in an order update", () => {
    expect(() =>
      applyChapterOrder(chapters, ["published-a", "published-a", "draft", "scheduled"]),
    ).toThrow("duplicates");
  });

  it("exposes only published chapters in current order", () => {
    const ordered = applyChapterOrder(chapters, [
      "published-b",
      "draft",
      "scheduled",
      "published-a",
    ]);
    expect(publicChapters(ordered).map((chapter) => chapter.id)).toEqual([
      "published-b",
      "published-a",
    ]);
  });

  it("validates future schedule times", () => {
    expect(isScheduleTimeValid(2000, 1000)).toBe(true);
    expect(isScheduleTimeValid(1000, 1000)).toBe(false);
    expect(isScheduleTimeValid(999, 1000)).toBe(false);
  });

  it("does not expose standard publish actions for already published chapters", () => {
    expect(canUseStandardPublishingActions("draft")).toBe(true);
    expect(canUseStandardPublishingActions("scheduled")).toBe(true);
    expect(canUseStandardPublishingActions("hidden")).toBe(true);
    expect(canUseStandardPublishingActions("published")).toBe(false);
  });

  it("rejects standard publish and schedule transitions for published chapters", () => {
    expect(() => assertCanPublishNow("published")).toThrow(
      "PUBLISHED_CHAPTER_PUBLISH_FORBIDDEN",
    );
    expect(() => assertCanScheduleChapter("published")).toThrow(
      "PUBLISHED_CHAPTER_SCHEDULE_FORBIDDEN",
    );
    expect(() => assertCanPublishNow("draft")).not.toThrow();
    expect(() => assertCanScheduleChapter("scheduled")).not.toThrow();
  });

  it("publishes a scheduled chapter only after its scheduled time", () => {
    const waiting = publishScheduledChapter(
      { id: "c1", status: "scheduled" as const, sortOrder: 1, scheduledFor: 2000 },
      1000,
    );
    const published = publishScheduledChapter(
      { id: "c1", status: "scheduled" as const, sortOrder: 1, scheduledFor: 2000 },
      2000,
    );

    expect(waiting.status).toBe("scheduled");
    expect(published).toMatchObject({
      status: "published",
      publishedAt: 2000,
      scheduledFor: undefined,
    });
  });
});
