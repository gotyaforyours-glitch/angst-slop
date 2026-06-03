import type { ChapterBlock } from "@/lib/content";
import type { RichTextSpan } from "@/lib/sample-content";

/**
 * Renders stored chapter blocks as clean prose. This is the public reader:
 * it never imports the editor (TipTap stays in the CMS bundle only).
 */
export function ChapterProse({ blocks }: { blocks: ChapterBlock[] }) {
  return (
    <div className="reader-prose" data-reader-progress-target>
      {blocks.map((block, index) => {
        if (block.type === "paragraph") {
          return <p key={index}>{renderSpans(block.spans, block.text)}</p>;
        }
        if (block.type === "blockquote") {
          return (
            <blockquote key={index}>
              <p>{renderSpans(block.spans, block.text)}</p>
            </blockquote>
          );
        }
        return (
          <div
            key={index}
            className="scene-break"
            role="separator"
            aria-label="Scene break"
          >
            <span aria-hidden="true" />
            <span aria-hidden="true" />
            <span aria-hidden="true" />
          </div>
        );
      })}
    </div>
  );
}

function renderSpans(spans: RichTextSpan[] | undefined, fallback: string) {
  const normalized = spans?.length ? spans : [{ text: fallback }];
  return normalized.map((span, index) => {
    let node: React.ReactNode = span.text;
    if (span.marks?.includes("italic")) {
      node = <em>{node}</em>;
    }
    if (span.marks?.includes("bold")) {
      node = <strong>{node}</strong>;
    }
    return <span key={index}>{node}</span>;
  });
}
