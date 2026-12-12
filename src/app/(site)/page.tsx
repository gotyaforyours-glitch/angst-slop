import type { CSSProperties } from "react";
import Link from "next/link";
import { publicMetadata } from "@/lib/metadata";
import { FeaturedCard, StoryRow } from "@/components/story-card";
import {
  getFirstPublishedChapter,
  getHomeContent,
  type Tag,
} from "@/lib/content";
import { formatDate } from "@/lib/format";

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
  const startingStory = featured[0] ?? latest[0];
  const startingChapter = startingStory
    ? getFirstPublishedChapter(startingStory)
    : undefined;
  const startingHref =
    startingStory && startingChapter
      ? `/stories/${startingStory.slug}/chapters/${startingChapter.slug}`
      : startingStory
        ? `/stories/${startingStory.slug}`
        : undefined;
  const tagCounts = new Map(
    archive.tags.map((tag) => [
      tag.slug,
      archive.stories.filter((story) =>
        story.tags.some((storyTag) => storyTag.slug === tag.slug),
      ).length,
    ]),
  );
  const activeTags = archive.tags
    .filter(
      (tag) => tag.kind !== "warning" && (tagCounts.get(tag.slug) ?? 0) > 0,
    )
    .sort((first, second) => {
      const preferred = ["letters", "first-love"];
      const firstRank = preferred.indexOf(first.slug);
      const secondRank = preferred.indexOf(second.slug);
      return (
        (firstRank === -1 ? 99 : firstRank) -
        (secondRank === -1 ? 99 : secondRank)
      );
    })
    .slice(0, 2);
  const fallbackBrowseCards = [
    {
      href: "/ongoing",
      label: "status",
      title: "Ongoing",
      copy: "Unfinished rooms, still open to the weather.",
      count: ongoingCount,
    },
    {
      href: "/series",
      label: "series",
      title: "Series",
      copy: "Linked stories gathered by world, wound, or shared weather.",
      count: seriesCount,
    },
  ];
  const browseCards = [
    {
      href: "/completed",
      label: "status",
      title: "Completed",
      copy: "Finished pieces, sealed but not necessarily healed.",
      count: completedCount,
    },
    ...activeTags.map((tag) => ({
      href: `/tags/${tag.slug}`,
      label: tag.kind,
      title: tag.label,
      copy: tagCopy(tag, tagCounts.get(tag.slug) ?? 0),
      count: tagCounts.get(tag.slug) ?? 0,
    })),
    ...fallbackBrowseCards.slice(0, Math.max(0, 2 - activeTags.length)),
    {
      href: "/tags",
      label: "index",
      title: "All tags",
      copy: "A clean taxonomy for future ghosts, fragments, salt air, and ache.",
      count: archive.tags.length,
    },
  ].slice(0, 4);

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
                <dt>{formatDate(lastUpdated)}</dt>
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
            <span className="section-aside">Status, tags, and series</span>
          </div>
          <div className="browse-grid">
            {browseCards.map((card, index) => (
              <Link className="browse-card" href={card.href} key={card.href}>
                <span className="browse-tab" aria-hidden="true">
                  {String(index + 1).padStart(3, "0")}
                </span>
                <span className="tag">{card.label}</span>
                <strong>{card.title}</strong>
                <p>{card.copy}</p>
                <span className="browse-count">{card.count}</span>
              </Link>
            ))}
          </div>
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
