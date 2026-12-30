import { readingHref } from "@/lib/one-shot";
import type { CSSProperties } from "react";
import Link from "next/link";
import { publicMetadata } from "@/lib/metadata";
import { FeaturedCard, StoryRow } from "@/components/story-card";
import { BulletinBoard } from "@/components/author-note";
import {
  getFirstPublishedChapter,
  getHomeContent,
  type Tag,
} from "@/lib/content";
import { formatDate, formatDateCompact } from "@/lib/format";

export const dynamic = "force-dynamic";

const HOME_TITLE = "Stories for the ache that stayed.";
const HOME_DESCRIPTION =
  "A home for melancholic light novels, unsent letters, fractured romance, salt air, old wounds, and sweetness sharp enough to hurt.";

export const metadata = publicMetadata({
  path: "/",
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
});

function revealStyle(index: number): CSSProperties {
  return { "--reveal-index": index } as CSSProperties;
}

function plural(value: number, singular: string, pluralLabel = `${singular}s`) {
  return `${value} ${value === 1 ? singular : pluralLabel}`;
}

function tagCopy(tag: Tag, count: number) {
  const keyed: Record<string, string> = {
    letters: "Things written because silence had nowhere else to go.",
    "first-love": "The old weather. The bruise that learned your name first.",
  };

  return (
    keyed[tag.slug] ?? `${plural(count, "story", "stories")} preserved here.`
  );
}

export default async function HomePage() {
  const {
    archive,
    featured,
    latest,
    totalChapters,
    ongoingCount,
    completedCount,
    seriesCount,
    lastUpdated,
  } = await getHomeContent();
  const bulletin = archive.bulletin ?? [];
  const startingStory = featured[0] ?? latest[0];
  const startingChapter = startingStory
    ? getFirstPublishedChapter(startingStory)
    : undefined;
  const startingHref =
    startingStory && startingChapter
      ? readingHref(startingStory, startingChapter.slug)
      : startingStory
        ? `/stories/${startingStory.slug}`
        : undefined;
  const countFor = (slug: string) =>
    archive.stories.filter(
      (story) =>
        story.tags.some((tag) => tag.slug === slug) ||
        story.warnings.some((tag) => tag.slug === slug),
    ).length;
  const shelf = (kind: Tag["kind"]) =>
    archive.tags
      .filter((tag) => tag.kind === kind)
      .map((tag) => ({ href: `/tags/${tag.slug}`, label: tag.label, count: countFor(tag.slug) }))
      .filter((option) => option.count > 0)
      .sort((first, second) => second.count - first.count || first.label.localeCompare(second.label));
  const browseShelves = [
    {
      title: "Status",
      copy: "Sealed, or still open to the weather.",
      options: [
        { href: "/completed", label: "Completed", count: completedCount },
        { href: "/ongoing", label: "Ongoing", count: ongoingCount },
        { href: "/series", label: "Series", count: seriesCount },
      ].filter((option) => option.count > 0),
    },
    { title: "Genre", copy: "What kind of ache.", options: shelf("genre") },
    { title: "Trope", copy: "The shapes it keeps taking.", options: shelf("trope") },
    { title: "Warnings", copy: "Read with care.", options: shelf("warning") },
  ];
  const SHELF_LIMIT = 8;

  return (
    <main className="page-frame home-frame">
      <section className="masthead reveal" style={revealStyle(0)}>
        <div className="masthead-copyblock">
          <p className="page-eyebrow">beautiful ache / preserved softly</p>
          <h1 className="masthead-title">{HOME_TITLE}</h1>
          <p className="masthead-copy">{HOME_DESCRIPTION}</p>
          <div className="button-row masthead-actions">
            {startingHref ? (
              <Link className="button button-primary" href={startingHref}>
                Start reading
              </Link>
            ) : null}
            <Link className="button" href="#browse">
              Browse by ache
            </Link>
          </div>
          <dl className="masthead-stat" aria-label="Archive statistics">
            <div>
              <dt>{archive.stories.length}</dt>
              <dd>
                {archive.stories.length === 1
                  ? "story preserved"
                  : "stories preserved"}
              </dd>
            </div>
            <div>
              <dt>{totalChapters}</dt>
              <dd>
                {totalChapters === 1
                  ? "letter published"
                  : "letters published"}
              </dd>
            </div>
            {lastUpdated ? (
              <div>
                <dt>{formatDateCompact(lastUpdated)}</dt>
                <dd>last ache archived</dd>
              </div>
            ) : null}
          </dl>
        </div>
        {startingStory ? (
          <aside className="letter-object" aria-label="Featured archive object">
            <span className="letter-stamp" aria-hidden="true">
              <span>archived</span>
              <span className="letter-stamp-date">
                {lastUpdated ? formatDate(lastUpdated) : "still warm"}
              </span>
            </span>
            <h2>{startingStory.title}</h2>
            <p>{startingStory.synopsis}</p>
          </aside>
        ) : null}
      </section>

      <div className="section-stack">
        <div className={`home-notes-row${bulletin.length > 0 ? " has-notes" : ""}`}>
          <div className="home-notes-main">
        {featured.length > 0 ? (
          <section
            className="section reveal"
            style={revealStyle(1)}
            aria-labelledby="featured-heading"
          >
            <div className="section-head">
              <div>
                <p className="page-eyebrow">latest preservation</p>
                <h2 className="section-title" id="featured-heading">
                  Open the letterbox.
                </h2>
              </div>
              <span className="section-aside">
                {plural(
                  featured.length,
                  "preserved story",
                  "preserved stories",
                )}
              </span>
            </div>
            <div className="featured-grid">
              {featured.map((story, index) => (
                <FeaturedCard key={story.slug} story={story} index={index} />
              ))}
            </div>
          </section>
        ) : null}
          </div>
          <BulletinBoard posts={bulletin} />
        </div>

        <section
          className="section reveal"
          style={revealStyle(2)}
          aria-labelledby="browse-heading"
          id="browse"
        >
          <div className="section-head">
            <div>
              <p className="page-eyebrow">browse the archive</p>
              <h2 className="section-title" id="browse-heading">
                Read by wound.
              </h2>
            </div>
            <span className="section-aside">Status, genre, trope, warnings</span>
          </div>
          <div className="browse-grid browse-shelves">
            {browseShelves.map((shelfItem, index) => (
              <div className="browse-card browse-shelf" key={shelfItem.title}>
                <span className="browse-tab" aria-hidden="true">
                  {String(index + 1).padStart(3, "0")}
                </span>
                <h3 className="browse-shelf-title">{shelfItem.title}</h3>
                <p>{shelfItem.copy}</p>
                <ul className="browse-options">
                  {shelfItem.options.slice(0, SHELF_LIMIT).map((option) => (
                    <li key={option.href}>
                      <Link href={option.href}>
                        <span>{option.label}</span>
                        <span className="browse-option-count">{option.count}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                {shelfItem.options.length > SHELF_LIMIT ? (
                  <Link className="browse-more" href="/tags">
                    + {shelfItem.options.length - SHELF_LIMIT} more →
                  </Link>
                ) : null}
              </div>
            ))}
          </div>
          <p className="browse-all">
            <Link href="/tags">See every tag →</Link>
          </p>
        </section>

        <section
          className="section reveal"
          style={revealStyle(3)}
          aria-labelledby="latest-heading"
        >
          <div className="section-head">
            <div>
              <p className="page-eyebrow">latest updates</p>
              <h2 className="section-title" id="latest-heading">
                Newly opened.
              </h2>
            </div>
            <span className="section-aside">By most recent chapter</span>
          </div>
          <div className="story-list">
            {latest.map((story) => (
              <StoryRow key={story.slug} story={story} />
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
