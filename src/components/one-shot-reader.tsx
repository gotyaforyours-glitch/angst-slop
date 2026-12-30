import Link from "next/link";
import type { PublicComment } from "@/lib/comments";
import type { Chapter, PublicStory } from "@/lib/content";
import { countWords, formatDate, formatReadingTime } from "@/lib/format";
import { AuthorNote } from "./author-note";
import { ChapterPhotos } from "./chapter-photos";
import { ChapterProse } from "./chapter-prose";
import { ChapterSong } from "./chapter-song";
import { ArrowLeft } from "./icons";
import { ReaderProgress } from "./reader-progress";
import { StoryComments } from "./story-comments";
import { TagList } from "./story-meta";
import { StoryVision } from "./story-vision";

/** A one-shot: details, warnings and the full text on one page. */
export function OneShotReader({
  story,
  chapter,
  comments,
}: {
  story: PublicStory;
  chapter: Chapter;
  comments: PublicComment[];
}) {
  const warningNotes = story.warnings.filter((tag) => tag.note);
  return (
    <>
      <ReaderProgress />
      <main className="reader-shell" data-one-shot-chapter={chapter.slug}>
        <div className="reader-frame">
          <div className="reader-top">
            {story.series ? (
              <Link className="reader-backlink" href={`/series/${story.series.slug}`}>
                <ArrowLeft />
                {story.series.title}
              </Link>
            ) : (
              <Link className="reader-backlink" href="/">
                <ArrowLeft />
                Archive
              </Link>
            )}
            {story.coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="one-shot-cover" src={story.coverUrl} alt={`${story.title} cover art`} />
            ) : null}
            <h1 className="reader-chapter-title">{story.title}</h1>
            <div className="reader-chapter-meta">
              <span>One-shot</span>
              {chapter.publishedAt ? (
                <>
                  <span className="meta-sep" aria-hidden="true">/</span>
                  <span>{formatDate(chapter.publishedAt)}</span>
                </>
              ) : null}
              <span className="meta-sep" aria-hidden="true">/</span>
              <span>{formatReadingTime(countWords(chapter.blocks))}</span>
            </div>
          </div>

          <div className="one-shot-intro">
            <p className="one-shot-synopsis">{story.synopsis}</p>
            <AuthorNote text={story.authorNote} />
            {story.tags.length > 0 ? <TagList tags={story.tags} /> : null}
            {story.warnings.length > 0 ? (
              <div className="warnings">
                <p className="hub-field-label">Content warnings</p>
                <TagList tags={story.warnings} />
                {warningNotes.map((tag) => (
                  <p key={tag.slug}>
                    <strong>{tag.label}.</strong> {tag.note}
                  </p>
                ))}
              </div>
            ) : null}
            <StoryVision url={story.visionUrl} title={story.title} />
          </div>

          <ChapterSong url={chapter.songUrl} label={chapter.songLabel} />
          <ChapterPhotos urls={chapter.photoUrls} title={story.title} />
          <ChapterProse blocks={chapter.blocks} />
          <StoryComments storySlug={story.slug} comments={comments} />
        </div>
      </main>
    </>
  );
}
