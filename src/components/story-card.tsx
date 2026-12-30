import Link from "next/link";
import { CoverPlaceholder } from "./cover-placeholder";
import { StatusBadge, TagList } from "./story-meta";
import { ArrowRight } from "./icons";
import {
  chapterWordCount,
  getFirstPublishedChapter,
  type PublicStory,
} from "@/lib/content";
import { formatDate, formatWordCount } from "@/lib/format";
import { oneShotChapter, readingHref } from "@/lib/one-shot";

/** Catalogue row: small folded-page cover, title, meta, synopsis, tags. */
export function StoryRow({ story }: { story: PublicStory }) {
  const chapterCount = story.chapters.length;
  const series = story.series;
  const href = `/stories/${story.slug}`;

  return (
    <article className="story-row">
      <Link
        className="story-row-cover"
        href={href}
        aria-hidden="true"
        tabIndex={-1}
      >
        <CoverPlaceholder
          title={story.title}
          seed={story.slug}
          coverUrl={story.coverUrl}
        />
      </Link>
      <div className="story-row-body">
        <h3 className="card-heading">
          <Link className="story-title-link" href={href}>
            {story.title}
          </Link>
        </h3>
        <div className="meta-line">
          <StatusBadge status={story.status} />
          {series ? (
            <>
              <span className="meta-sep" aria-hidden="true">
                /
              </span>
              <span>
                Part of <Link href={`/series/${series.slug}`}>{series.title}</Link>
              </span>
            </>
          ) : null}
          <span className="meta-sep" aria-hidden="true">
            /
          </span>
          <span>Updated {formatDate(story.updatedAt)}</span>
          <span className="meta-sep" aria-hidden="true">
            /
          </span>
          <span>
            {oneShotChapter(story)
              ? "One-shot"
              : `${chapterCount} ${chapterCount === 1 ? "chapter" : "chapters"}`}
          </span>
        </div>
        <p className="story-synopsis">{story.synopsis}</p>
        <TagList
          tags={[...story.tags, ...story.warnings]}
          limit={6}
          moreHref={href}
        />
      </div>
    </article>
  );
}

/** Featured panel: larger archive object with tags, actions, and chapter ledger. */
const FEATURED_CHAPTER_LIMIT = 7;

export function FeaturedCard({
  story,
  index = 0,
}: {
  story: PublicStory;
  index?: number;
}) {
  const first = getFirstPublishedChapter(story);
  const oneShot = oneShotChapter(story);
  const href = `/stories/${story.slug}`;

  return (
    <article className={`featured-card${oneShot ? " is-one-shot" : ""}`}>
      <div className="folder-tab" aria-hidden="true">
        <span className="folder-tab-num">
          {String(index + 1).padStart(3, "0")}
        </span>
        <span className="folder-tab-name">{story.title}</span>
      </div>
      <div className="featured-card-body">
        <TagList
          tags={[...story.tags, ...story.warnings]}
          limit={6}
          moreHref={href}
        />
        <h3 className="featured-title">
          <Link href={href}>{story.title}</Link>
        </h3>
        <p className="featured-copy">{story.synopsis}</p>
        <div className="featured-meta">
          <StatusBadge status={story.status} />
          <span>{formatDate(story.updatedAt)}</span>
          <span>
            {oneShot
              ? `One-shot, ${formatWordCount(chapterWordCount(oneShot))}`
              : `${story.chapters.length} ${story.chapters.length === 1 ? "chapter" : "chapters"}`}
          </span>
        </div>
        <div className="button-row">
          {first ? (
            <Link
              className="button button-primary"
              href={readingHref(story, first.slug)}
            >
              Start reading
              <ArrowRight />
            </Link>
          ) : null}
          {oneShot ? null : (
            <Link className="button" href={href}>
              View chapters
            </Link>
          )}
        </div>
      </div>
      {oneShot ? null : (
      <aside className="featured-chapters" aria-label={`${story.title} chapters`}>
        <p className="page-eyebrow">chapters</p>
        <div className="chapter-list is-featured">
          {story.chapters.slice(0, FEATURED_CHAPTER_LIMIT).map((chapter, index) => {
            const words = chapterWordCount(chapter);
            return (
              <Link
                className="chapter-link"
                href={`/stories/${story.slug}/chapters/${chapter.slug}`}
                key={chapter.slug}
              >
                <span className="chapter-num">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="chapter-name">{chapter.title}</span>
                <span className="chapter-meta">
                  <span>{formatWordCount(words)}</span>
                </span>
              </Link>
            );
          })}
        </div>
        {story.chapters.length > FEATURED_CHAPTER_LIMIT ? (
          <Link className="featured-more" href={`/stories/${story.slug}#chapters`}>
            + {story.chapters.length - FEATURED_CHAPTER_LIMIT} more{" "}
            {story.chapters.length - FEATURED_CHAPTER_LIMIT === 1 ? "chapter" : "chapters"} →
          </Link>
        ) : null}
      </aside>
      )}
    </article>
  );
}
