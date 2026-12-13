import type { CmsChapter, CmsStory } from "@/lib/cms-types";
import { formatScheduledDateTime } from "@/lib/format";

/**
 * Plain-language "can readers see this?" answers. The raw status words
 * (ongoing, completed, draft) describe the story's progress; these describe
 * visibility, which is what the author needs to know while writing.
 */
export type LiveTone = "live" | "scheduled" | "private" | "hidden";

export type LiveState = { tone: LiveTone; label: string; detail: string };

export function storyIsPublic(story: CmsStory) {
  return (
    (story.status === "ongoing" || story.status === "completed") &&
    story.counts.published > 0
  );
}

export function storyLiveState(story: CmsStory): LiveState {
  if (story.status === "hidden" || story.status === "archived") {
    return {
      tone: "hidden",
      label: "Hidden",
      detail: "Taken off the site. Only you can see it.",
    };
  }
  if (storyIsPublic(story)) {
    const progress = story.status === "completed" ? "Completed" : "Ongoing";
    return {
      tone: "live",
      label: "Live",
      detail: `${progress}. Readers can see ${story.counts.published} published chapter${
        story.counts.published === 1 ? "" : "s"
      }.`,
    };
  }
  if (story.counts.scheduled > 0) {
    return {
      tone: "scheduled",
      label: "Not live yet",
      detail: "Goes live when its first scheduled chapter does.",
    };
  }
  return {
    tone: "private",
    label: "Not live",
    detail: "Private draft. Only you can see it.",
  };
}

export function chapterLiveState(chapter: CmsChapter, story: CmsStory): LiveState {
  if (chapter.status === "published") {
    if (story.status === "hidden" || story.status === "archived") {
      return {
        tone: "hidden",
        label: "Published, but hidden",
        detail: "This chapter is published, but its story is hidden, so readers can't see it.",
      };
    }
    return {
      tone: "live",
      label: "Live",
      detail: "Readers can see this chapter. Saving changes updates it on the site.",
    };
  }
  if (chapter.status === "scheduled") {
    return {
      tone: "scheduled",
      label: "Scheduled",
      detail: chapter.scheduledFor
        ? `Goes live ${formatScheduledDateTime(chapter.scheduledFor)}.`
        : "Waiting for its scheduled time.",
    };
  }
  if (chapter.status === "hidden" || chapter.status === "archived") {
    return {
      tone: "hidden",
      label: "Hidden",
      detail: "Taken off the site. Only you can see it.",
    };
  }
  return {
    tone: "private",
    label: "Not live",
    detail: "Draft. Only you can see it until you publish or schedule it.",
  };
}

export function LiveBadge({
  state,
  size = "sm",
}: {
  state: LiveState;
  size?: "sm" | "lg";
}) {
  return (
    <span
      className={`cms-live is-${state.tone}${size === "lg" ? " is-lg" : ""}`}
      title={state.detail}
    >
      <span className="cms-live-dot" aria-hidden="true" />
      {state.label}
    </span>
  );
}

export function sumWords(chapters: CmsChapter[]) {
  return chapters.reduce((total, chapter) => total + (chapter.wordCount ?? 0), 0);
}
