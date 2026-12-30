type OneShotLike<C> = { slug: string; oneShot?: boolean; chapters: C[] };

/**
 * The single chapter of a one-shot, or undefined when the story should keep
 * its chapter list (not marked, or it has grown past one chapter).
 */
export function oneShotChapter<C>(story: OneShotLike<C>): C | undefined {
  return story.oneShot && story.chapters.length === 1 ? story.chapters[0] : undefined;
}

/** Where "read this chapter" goes: one-shots live at the story address itself. */
export function readingHref(story: OneShotLike<{ slug: string }>, chapterSlug: string) {
  return oneShotChapter(story)
    ? `/stories/${story.slug}`
    : `/stories/${story.slug}/chapters/${chapterSlug}`;
}

/** Admin: clicking a one-shot opens its text instead of a list of one. */
export function adminStoryHref(story: OneShotLike<{ slug: string }>) {
  const only = oneShotChapter(story);
  return only
    ? `/admin/stories/${story.slug}/chapters/${only.slug}`
    : `/admin/stories/${story.slug}`;
}
