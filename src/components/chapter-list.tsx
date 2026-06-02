import Link from "next/link";
import { chapterWordCount, type Chapter } from "@/lib/content";
import { formatDate, formatWordCount } from "@/lib/format";

type ChapterListProps = {
  storySlug: string;
  chapters: Chapter[];
  currentSlug?: string;
};

export function ChapterList({
  storySlug,
  chapters,
  currentSlug,
}: ChapterListProps) {
  return (
    <div className="chapter-list">
      {chapters.map((chapter, index) => {
        const words = chapterWordCount(chapter);
        const isCurrent = chapter.slug === currentSlug;
        return (
          <Link
            key={chapter.slug}
            className="chapter-link"
            href={`/stories/${storySlug}/chapters/${chapter.slug}`}
            aria-current={isCurrent ? "page" : undefined}
          >
            <span className="chapter-num">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="chapter-name">{chapter.title}</span>
            <span className="chapter-meta">
              {chapter.publishedAt ? (
                <span>{formatDate(chapter.publishedAt)}</span>
              ) : null}
              <span>{formatWordCount(words)}</span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}
