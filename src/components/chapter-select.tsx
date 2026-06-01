"use client";

import { useRouter } from "next/navigation";
import { ChevronDown } from "./icons";

type ChapterSelectProps = {
  storySlug: string;
  chapters: { slug: string; title: string }[];
  currentSlug: string;
};

export function ChapterSelect({
  storySlug,
  chapters,
  currentSlug,
}: ChapterSelectProps) {
  const router = useRouter();

  return (
    <div className="chapter-jump">
      <label className="chapter-jump-label" htmlFor="chapter-jump">
        Jump to chapter
      </label>
      <div className="select-wrap">
        <select
          id="chapter-jump"
          value={currentSlug}
          onChange={(event) => {
            const next = event.target.value;
            if (next !== currentSlug) {
              router.push(`/stories/${storySlug}/chapters/${next}`);
            }
          }}
        >
          {chapters.map((chapter, index) => (
            <option key={chapter.slug} value={chapter.slug}>
              {`${index + 1}. ${chapter.title}`}
            </option>
          ))}
        </select>
        <ChevronDown className="select-chevron" />
      </div>
    </div>
  );
}
