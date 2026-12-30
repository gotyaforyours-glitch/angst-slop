import Link from "next/link";
import type { CmsStory } from "@/lib/cms-types";
import { formatDate, formatWordCount } from "@/lib/format";
import { adminStoryHref, oneShotChapter } from "@/lib/one-shot";
import { LiveBadge, storyLiveState, sumWords } from "./cms-live";

/**
 * Story worklist, used on Home and inside each shelf on the Stories page.
 * One click on a story opens its workspace (chapters first).
 */
export function StoriesRows({ stories }: { stories: CmsStory[] }) {
  return (
    <ul className="cms-story-list">
      {stories.map((story) => {
        const live = storyLiveState(story);
        const chapterCount = story.chapters.length;
        return (
          <li key={story.id} className="cms-story-item">
            <Link className="cms-story-link" href={adminStoryHref(story)}>
              <span className="cms-story-main">
                <span className="cms-story-title">{story.title}</span>
                <span className="cms-story-sub">
                  {oneShotChapter(story)
                    ? "One-shot"
                    : `${chapterCount} chapter${chapterCount === 1 ? "" : "s"}`}
                  <span className="meta-sep" aria-hidden="true">
                    ·
                  </span>
                  {formatWordCount(sumWords(story.chapters))}
                  {story.counts.draft > 0 && !oneShotChapter(story) ? (
                    <>
                      <span className="meta-sep" aria-hidden="true">
                        ·
                      </span>
                      <span className="cms-story-flag">
                        {story.counts.draft} unpublished
                      </span>
                    </>
                  ) : null}
                  {story.counts.scheduled > 0 ? (
                    <>
                      <span className="meta-sep" aria-hidden="true">
                        ·
                      </span>
                      <span>{story.counts.scheduled} scheduled</span>
                    </>
                  ) : null}
                </span>
              </span>
              <span className="cms-story-side">
                <LiveBadge state={live} />
                <span className="cms-story-date">Edited {formatDate(story.updatedAt)}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
