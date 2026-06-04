import type { CSSProperties } from "react";
import Link from "next/link";
import { publicMetadata } from "@/lib/metadata";
import { FeaturedCard, StoryRow } from "@/components/story-card";
import { getHomeContent } from "@/lib/content";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

const HOME_TITLE = "Stories for the ache that stayed.";
const HOME_DESCRIPTION =
  "pen against paper. words on the screen. digital footprints of a wandering mind. a home for melancholic light novels, fractured romance, and stories that taste like salt air, old wounds, and sweetness sharp enough to hurt.";

export const metadata = publicMetadata({
  path: "/",
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
});

function revealStyle(index: number): CSSProperties {
  return { "--reveal-index": index } as CSSProperties;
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

  return (
    <main className="page-frame">
      <section className="masthead reveal" style={revealStyle(0)}>
        <h1 className="masthead-title">{HOME_TITLE}</h1>
        <p className="masthead-copy">
          <strong>
            pen against paper. words on the screen. digital footprints of a
            wandering mind.
          </strong>
          <br />
          a home for melancholic light novels, fractured romance, and stories
          that taste like salt air, old wounds, and sweetness sharp enough to
          hurt.
        </p>
        <p className="masthead-stat">
          <span>
            {archive.stories.length}{" "}
            {archive.stories.length === 1 ? "story" : "stories"}
          </span>
          <span className="meta-sep" aria-hidden="true">
            /
          </span>
          <span>{totalChapters} published chapters</span>
          {lastUpdated ? (
            <>
              <span className="meta-sep" aria-hidden="true">
                /
              </span>
              <span>Last update {formatDate(lastUpdated)}</span>
            </>
          ) : null}
        </p>
      </section>

      <div className="section-stack">
        {featured.length > 0 ? (
          <section
            className="section reveal"
            style={revealStyle(1)}
            aria-labelledby="featured-heading"
          >
            <div className="section-head">
              <h2 className="section-title" id="featured-heading">
                Featured
              </h2>
              <span className="section-aside">Where to begin</span>
            </div>
            <div className="featured-grid">
              {featured.map((story) => (
                <FeaturedCard key={story.slug} story={story} />
              ))}
            </div>
          </section>
        ) : null}

        <section
          className="section reveal"
          style={revealStyle(2)}
          aria-labelledby="latest-heading"
        >
          <div className="section-head">
            <h2 className="section-title" id="latest-heading">
              Latest updates
            </h2>
            <span className="section-aside">By most recent chapter</span>
          </div>
          <div className="story-list">
            {latest.map((story) => (
              <StoryRow key={story.slug} story={story} />
            ))}
          </div>
        </section>

        <section
          className="section reveal"
          style={revealStyle(3)}
          aria-labelledby="browse-heading"
        >
          <div className="section-head">
            <h2 className="section-title" id="browse-heading">
              Browse the archive
            </h2>
          </div>
          <div className="tag-cloud">
            <Link className="tag-chip" href="/ongoing">
              Ongoing
              <span className="tag-count">{ongoingCount}</span>
            </Link>
            <Link className="tag-chip" href="/completed">
              Completed
              <span className="tag-count">{completedCount}</span>
            </Link>
            <Link className="tag-chip" href="/series">
              Series
              <span className="tag-count">{seriesCount}</span>
            </Link>
            <Link className="tag-chip" href="/tags">
              All tags
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
