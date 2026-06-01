import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ReaderProgress } from "@/components/reader-progress";
import { ChapterProse } from "@/components/chapter-prose";
import { ChapterSelect } from "@/components/chapter-select";
import { ArrowLeft, ArrowRight } from "@/components/icons";
import {
  getAdjacentChapters,
  getPublishedChapter,
  getPublishedChapters,
  getStory,
} from "@/lib/sample-content";
import { countWords, formatDate, formatReadingTime } from "@/lib/format";

type Params = {
  params: Promise<{ storySlug: string; chapterSlug: string }>;
};

function excerpt(text: string, max = 155): string {
  if (text.length <= max) {
    return text;
  }
  return `${text.slice(0, max).trimEnd()}...`;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { storySlug, chapterSlug } = await params;
  const story = getStory(storySlug);
  const chapter = story
    ? getPublishedChapter(story, chapterSlug)
    : undefined;
  if (!story || !chapter) {
    return { title: "Chapter not found" };
  }
  const firstParagraph = chapter.blocks.find(
    (block) => block.type === "paragraph",
  );
  return {
    title: `${chapter.title} - ${story.title}`,
    description: firstParagraph ? excerpt(firstParagraph.text) : story.synopsis,
  };
}

export default async function ReaderPage({ params }: Params) {
  const { storySlug, chapterSlug } = await params;
  const story = getStory(storySlug);
  if (!story) {
    notFound();
  }

  const chapter = getPublishedChapter(story, chapterSlug);
  if (!chapter) {
    notFound();
  }

  const chapters = getPublishedChapters(story);
  const index = chapters.findIndex((item) => item.slug === chapterSlug);
  const { previous, next } = getAdjacentChapters(story, chapterSlug);
  const words = countWords(chapter.blocks);

  return (
    <>
      <ReaderProgress />
      <main className="reader-shell">
        <div className="reader-frame">
          <div className="reader-top">
            <Link className="reader-backlink" href={`/stories/${story.slug}`}>
              <ArrowLeft />
              {story.title}
            </Link>
            <h1 className="reader-chapter-title">{chapter.title}</h1>
            <div className="reader-chapter-meta">
              <span>
                Chapter {index + 1} of {chapters.length}
              </span>
              {chapter.publishedAt ? (
                <>
                  <span className="meta-sep" aria-hidden="true">
                    /
                  </span>
                  <span>{formatDate(chapter.publishedAt)}</span>
                </>
              ) : null}
              <span className="meta-sep" aria-hidden="true">
                /
              </span>
              <span>{formatReadingTime(words)}</span>
            </div>
          </div>

          <ChapterProse blocks={chapter.blocks} />

          <nav className="reader-controls" aria-label="Chapter navigation">
            <ChapterSelect
              storySlug={story.slug}
              currentSlug={chapter.slug}
              chapters={chapters.map((item) => ({
                slug: item.slug,
                title: item.title,
              }))}
            />
            <div className="reader-nav">
              {previous ? (
                <Link
                  className="reader-nav-link"
                  href={`/stories/${story.slug}/chapters/${previous.slug}`}
                >
                  <span className="reader-nav-dir">
                    <ArrowLeft />
                    Previous
                  </span>
                  <span className="reader-nav-name">{previous.title}</span>
                </Link>
              ) : null}
              {next ? (
                <Link
                  className="reader-nav-link is-next"
                  href={`/stories/${story.slug}/chapters/${next.slug}`}
                >
                  <span className="reader-nav-dir">
                    Next
                    <ArrowRight />
                  </span>
                  <span className="reader-nav-name">{next.title}</span>
                </Link>
              ) : null}
            </div>
          </nav>
        </div>
      </main>
    </>
  );
}
