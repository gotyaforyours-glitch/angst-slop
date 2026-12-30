import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ReaderProgress } from "@/components/reader-progress";
import { ChapterProse } from "@/components/chapter-prose";
import { ChapterSong } from "@/components/chapter-song";
import { ChapterPhotos } from "@/components/chapter-photos";
import { ChapterSelect } from "@/components/chapter-select";
import { ChapterComments } from "@/components/story-comments";
import { ArrowLeft, ArrowRight } from "@/components/icons";
import { getReaderContent } from "@/lib/content";
import { oneShotChapter } from "@/lib/one-shot";
import { countWords, formatDate, formatReadingTime } from "@/lib/format";
import {
  metadataExcerpt,
  missingPublicMetadata,
  publicMetadata,
} from "@/lib/metadata";

type Params = {
  params: Promise<{ storySlug: string; chapterSlug: string }>;
};

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { storySlug, chapterSlug } = await params;
  const content = await getReaderContent(storySlug, chapterSlug);
  if (!content) {
    return missingPublicMetadata("Chapter not found");
  }
  const { story, chapter } = content;
  const firstParagraph = chapter.blocks.find(
    (block) => block.type === "paragraph",
  );
  return publicMetadata({
    title: `${chapter.title} - ${story.title}`,
    path: `/stories/${story.slug}/chapters/${chapter.slug}`,
    description: metadataExcerpt(firstParagraph?.text ?? story.synopsis),
    image: story.coverUrl,
    imageAlt: story.coverUrl ? `${story.title} cover art` : story.title,
  });
}

export default async function ReaderPage({ params }: Params) {
  const { storySlug, chapterSlug } = await params;
  const content = await getReaderContent(storySlug, chapterSlug);
  if (!content) {
    notFound();
  }

  const { story, chapter, chapters, previous, next, comments } = content;
  if (oneShotChapter(story)) {
    redirect(`/stories/${story.slug}`);
  }
  const index = chapters.findIndex((item) => item.slug === chapterSlug);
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

          <ChapterSong url={chapter.songUrl} label={chapter.songLabel} />

          <ChapterPhotos urls={chapter.photoUrls} title={chapter.title} />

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

          <ChapterComments
            storySlug={story.slug}
            chapterSlug={chapter.slug}
            comments={comments}
          />
        </div>
      </main>
    </>
  );
}
