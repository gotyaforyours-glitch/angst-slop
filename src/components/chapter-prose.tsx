import type { ChapterBlock } from "@/lib/sample-content";

/**
 * Renders stored chapter blocks as clean prose. This is the public reader:
 * it never imports the editor (TipTap stays in the CMS bundle only).
 */
export function ChapterProse({ blocks }: { blocks: ChapterBlock[] }) {
  return (
    <div className="reader-prose">
      {blocks.map((block, index) => {
        if (block.type === "paragraph") {
          return <p key={index}>{block.text}</p>;
        }
        if (block.type === "blockquote") {
          return (
            <blockquote key={index}>
              <p>{block.text}</p>
            </blockquote>
          );
        }
        return (
          <div key={index} className="scene-break" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        );
      })}
    </div>
  );
}
