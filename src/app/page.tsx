import type { CSSProperties } from "react";
import Link from "next/link";
import { FeaturedCard, StoryRow } from "@/components/story-card";
import {
  getFeaturedStories,
  getLatestUpdates,
  getPublishedChapters,
  getPublishedStories,
  getStoriesByStatus,
  getAllSeries,
} from "@/lib/sample-content";
import { formatDate } from "@/lib/format";

function revealStyle(index: number): CSSProperties {
  return { "--reveal-index": index } as CSSProperties;
}

export default function HomePage() {
  const featured = getFeaturedStories();
  const latest = getLatestUpdates();
  const allStories = getPublishedStories();

  const totalChapters = allStories.reduce(
    (sum, story) => sum + getPublishedChapters(story).length,
    0,
  );
  const ongoingCount = getStoriesByStatus("ongoing").length;
  const completedCount = getStoriesByStatus("completed").length;
  const seriesCount = getAllSeries().length;
  const lastUpdated = latest[0]?.updatedAt;

  return (
    <main className="page-frame">
      <section className="masthead reveal" style={revealStyle(0)}>
        <h1 className="masthead-title">Stories about the quiet kinds of damage.</h1>
        <p className="masthead-copy">
          An archive of original angst fiction, written slowly and meant to be
          read the same way. No accounts, no noise. Choose a story and stay a
          while.
        </p>
        <p className="masthead-stat">
          <span>
            {allStories.length} {allStories.length === 1 ? "story" : "stories"}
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
