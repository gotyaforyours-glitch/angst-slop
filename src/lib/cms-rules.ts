export type ContentStatus =
  | "draft"
  | "scheduled"
  | "published"
  | "hidden"
  | "archived";

export type OrderedChapterLike = {
  id: string;
  sortOrder: number;
  status: ContentStatus;
  scheduledFor?: number;
  publishedAt?: number;
};

export function applyChapterOrder<T extends OrderedChapterLike>(
  chapters: T[],
  orderedIds: string[],
) {
  if (chapters.length !== orderedIds.length) {
    throw new Error("ORDER_MISMATCH: every chapter must be included.");
  }
  if (new Set(orderedIds).size !== orderedIds.length) {
    throw new Error("ORDER_MISMATCH: chapter order cannot contain duplicates.");
  }

  const byId = new Map(chapters.map((chapter) => [chapter.id, chapter]));
  return orderedIds.map((id, index) => {
    const chapter = byId.get(id);
    if (!chapter) {
      throw new Error("ORDER_MISMATCH: ordered chapter not found.");
    }
    return { ...chapter, sortOrder: index + 1 };
  });
}

export function publicChapters<T extends OrderedChapterLike>(chapters: T[]) {
  return chapters
    .filter((chapter) => chapter.status === "published")
    .sort((first, second) => first.sortOrder - second.sortOrder);
}

export function isScheduleTimeValid(timestamp: number, now = Date.now()) {
  return Number.isFinite(timestamp) && timestamp > now;
}

export function canUseStandardPublishingActions(status: ContentStatus) {
  return status !== "published";
}

export function assertCanPublishNow(status: ContentStatus) {
  if (!canUseStandardPublishingActions(status)) {
    throw new Error(
      "PUBLISHED_CHAPTER_PUBLISH_FORBIDDEN: published chapters cannot be published again from the standard editor.",
    );
  }
}

export function assertCanScheduleChapter(status: ContentStatus) {
  if (!canUseStandardPublishingActions(status)) {
    throw new Error(
      "PUBLISHED_CHAPTER_SCHEDULE_FORBIDDEN: published chapters cannot be scheduled from the standard editor.",
    );
  }
}

export function publishScheduledChapter<T extends OrderedChapterLike>(
  chapter: T,
  now = Date.now(),
) {
  if (chapter.status !== "scheduled") {
    return chapter;
  }
  if (!chapter.scheduledFor || chapter.scheduledFor > now) {
    return chapter;
  }
  return {
    ...chapter,
    status: "published" as const,
    publishedAt: now,
    scheduledFor: undefined,
  };
}
