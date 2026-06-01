import Link from "next/link";
import { CoverPlaceholder } from "./cover-placeholder";
import { StatusBadge, TagList } from "./story-meta";
import { ArrowRight } from "./icons";
import {
  getFirstPublishedChapter,
  getPublishedChapters,
  getSeries,
  type Story,
} from "@/lib/sample-content";
import { formatDate } from "@/lib/format";

/** Catalogue row: small folded-page cover, title, meta, synopsis, tags. */
export function StoryRow({ story }: { story: Story }) {
  const chapterCount = getPublishedChapters(story).length;
  const series = story.seriesSlug ? getSeries(story.seriesSlug) : undefined;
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
            {chapterCount} {chapterCount === 1 ? "chapter" : "chapters"}
          </span>
        </div>
        <p className="story-synopsis">{story.synopsis}</p>
        <TagList slugs={[...story.tagSlugs, ...story.warningSlugs]} />
      </div>
    </article>
  );
}

/** Featured panel: larger presence with cover and a direct reading link. */
export function FeaturedCard({ story }: { story: Story }) {
  const first = getFirstPublishedChapter(story);
  const href = `/stories/${story.slug}`;

  return (
    <article className="featured-card">
      <Link
        className="featured-card-cover"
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
      <div className="featured-card-body">
        <StatusBadge status={story.status} />
        <h3 className="card-heading">
          <Link className="story-title-link" href={href}>
            {story.title}
          </Link>
        </h3>
        <p className="story-synopsis">{story.synopsis}</p>
        <TagList slugs={story.tagSlugs} />
        {first ? (
          <Link
            className="text-link"
            href={`/stories/${story.slug}/chapters/${first.slug}`}
          >
            Start reading
            <ArrowRight className="text-link-arrow" />
          </Link>
        ) : null}
      </div>
    </article>
  );
}
