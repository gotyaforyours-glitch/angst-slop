import Link from "next/link";
import type { Chapter } from "@/lib/sample-content";
import { countWords, formatDate, formatWordCount } from "@/lib/format";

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
        const words = countWords(chapter.blocks);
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
