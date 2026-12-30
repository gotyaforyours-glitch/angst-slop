import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CoverPlaceholder } from "@/components/cover-placeholder";
import { StatusBadge, TagList } from "@/components/story-meta";
import { ChapterList } from "@/components/chapter-list";
import { StoryVision } from "@/components/story-vision";
import { AuthorNote } from "@/components/author-note";
import { StoryRow } from "@/components/story-card";
import { OneShotReader } from "@/components/one-shot-reader";
import { StoryComments } from "@/components/story-comments";
import { ArrowRight } from "@/components/icons";
import {
  chapterWordCount,
  getFirstPublishedChapter,
  getLatestPublishedChapter,
  getReaderContent,
  getStoryHubContent,
} from "@/lib/content";
import { oneShotChapter } from "@/lib/one-shot";
import { formatDate, formatNumber } from "@/lib/format";
import {
  metadataExcerpt,
  missingPublicMetadata,
  publicMetadata,
} from "@/lib/metadata";

type Params = { params: Promise<{ storySlug: string }> };

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  ongoing: "Ongoing",
  completed: "Completed",
};

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { storySlug } = await params;
  const content = await getStoryHubContent(storySlug);
  if (!content) {
    return missingPublicMetadata("Story not found");
  }
  const { story } = content;
  return publicMetadata({
    title: story.title,
    path: `/stories/${story.slug}`,
    description: metadataExcerpt(story.synopsis),
    image: story.coverUrl,
    imageAlt: story.coverUrl ? `${story.title} cover art` : story.title,
  });
}

const revealStyle = (index: number): CSSProperties =>
  ({ "--reveal-index": index } as CSSProperties);

export default async function StoryHubPage({ params }: Params) {
  const { storySlug } = await params;
  const content = await getStoryHubContent(storySlug);
  if (!content) {
    notFound();
  }

  const { story, siblings, comments } = content;
  const only = oneShotChapter(story);
  const reader = only ? await getReaderContent(story.slug, only.slug) : null;
  if (reader) {
    // Comments left on the old chapter page stay with the story.
    const seen = new Set(comments.map((comment) => comment.id));
    const allComments = [
      ...comments,
      ...reader.comments.filter((comment) => !seen.has(comment.id)),
    ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return <OneShotReader story={story} chapter={reader.chapter} comments={allComments} />;
  }

  const chapters = story.chapters;
  const first = getFirstPublishedChapter(story);
  const latest = getLatestPublishedChapter(story);
  const series = story.series;
  const totalWords = chapters.reduce(
    (sum, chapter) => sum + chapterWordCount(chapter),
    0,
  );
  const warningTags = story.warnings;
  const warningNotes = warningTags.filter((tag) => tag.note);

  return (
    <main className="page-frame">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link href="/">Archive</Link>
        {series ? (
          <>
            <span className="breadcrumb-sep" aria-hidden="true">
              /
            </span>
            <Link href={`/series/${series.slug}`}>{series.title}</Link>
          </>
        ) : null}
        <span className="breadcrumb-sep" aria-hidden="true">
          /
        </span>
        <span>{story.title}</span>
      </nav>

      <article className="story-hub">
        <div className="hub-cover reveal" style={revealStyle(0)}>
          <CoverPlaceholder
            title={story.title}
            seed={story.slug}
            coverUrl={story.coverUrl}
            showTitle
          />
        </div>

        <header className="hub-head reveal" style={revealStyle(1)}>
          <StatusBadge status={story.status} />
          <h1 className="hub-title">{story.title}</h1>
          {series ? (
            <p className="hub-series-link">
              Part of <Link href={`/series/${series.slug}`}>{series.title}</Link>
            </p>
          ) : null}
        </header>

        <div className="hub-body reveal" style={revealStyle(2)}>
          <p className="hub-synopsis">{story.synopsis}</p>

          <AuthorNote text={story.authorNote} />

          <StoryVision url={story.visionUrl} title={story.title} />

          {story.tags.length > 0 ? (
            <div>
              <p className="hub-field-label">Tagged</p>
              <TagList tags={story.tags} />
            </div>
          ) : null}

          {story.warnings.length > 0 ? (
            <div className="warnings">
              <p className="hub-field-label">Content warnings</p>
              <TagList tags={story.warnings} />
              {warningNotes.length > 0 ? (
                <div className="warning-notes">
                  {warningNotes.map((tag) => (
                    <p key={tag.slug}>
                      <strong>{tag.label}.</strong> {tag.note}
                    </p>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {first ? (
            <div className="button-row">
              <Link
                className="button button-primary"
                href={`/stories/${story.slug}/chapters/${first.slug}`}
              >
                Start reading
                <ArrowRight />
              </Link>
              {latest && latest.slug !== first.slug ? (
                <Link
                  className="button"
                  href={`/stories/${story.slug}/chapters/${latest.slug}`}
                >
                  Latest chapter
                </Link>
              ) : null}
            </div>
          ) : null}

          {latest ? (
            <p className="meta-line">
              <span>Latest update</span>
              <span className="meta-sep" aria-hidden="true">
                /
              </span>
              <span>
                Chapter {chapters.length}: {latest.title}
              </span>
              {latest.publishedAt ? (
                <>
                  <span className="meta-sep" aria-hidden="true">
                    /
                  </span>
                  <span>{formatDate(latest.publishedAt)}</span>
                </>
              ) : null}
            </p>
          ) : null}
        </div>

        <dl className="hub-meta hub-meta-list">
          {series ? (
            <>
              <dt>Series</dt>
              <dd>
                <Link href={`/series/${series.slug}`}>{series.title}</Link>
              </dd>
            </>
          ) : null}
          <dt>Status</dt>
          <dd>{STATUS_LABEL[story.status] ?? story.status}</dd>
          <dt>Chapters</dt>
          <dd>{chapters.length} published</dd>
          {totalWords > 0 ? (
            <>
              <dt>Length</dt>
              <dd>{formatNumber(totalWords)} words</dd>
            </>
          ) : null}
          <dt>Updated</dt>
          <dd>{formatDate(story.updatedAt)}</dd>
        </dl>

        <aside className="hub-chapters" id="chapters" aria-labelledby="chapters-heading">
          <div className="chapters-panel">
            <div className="toc-ornament" aria-hidden="true" />
            <div className="section-head">
              <h2 className="section-title" id="chapters-heading">
                Table of Contents
              </h2>
              <span className="section-aside">{chapters.length}</span>
            </div>
            {chapters.length > 0 ? (
              <>
                <ChapterList storySlug={story.slug} chapters={chapters} />
                <p className="chapters-note">
                  Only published chapters appear here. Drafts and scheduled
                  chapters stay private until release.
                </p>
              </>
            ) : (
              <p className="chapters-note">
                No chapters have been published yet.
              </p>
            )}
          </div>
        </aside>
      </article>

      {siblings.length > 0 && series ? (
        <section className="hub-more" aria-labelledby="more-heading">
          <div className="section-head">
            <h2 className="section-title" id="more-heading">
              More in {series.title}
            </h2>
            <Link className="text-link" href={`/series/${series.slug}`}>
              View series
              <ArrowRight className="text-link-arrow" />
            </Link>
          </div>
          <div className="story-list">
            {siblings.map((item) => (
              <StoryRow key={item.slug} story={item} />
            ))}
          </div>
        </section>
      ) : null}

      <StoryComments storySlug={story.slug} comments={comments} />
    </main>
  );
}
