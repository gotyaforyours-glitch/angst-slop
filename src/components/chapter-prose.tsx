import type { ChapterBlock } from "@/lib/content";
import type { RichTextSpan } from "@/lib/sample-content";

type Group =
  | { kind: "block"; block: ChapterBlock; index: number }
  | { kind: "redacted"; blocks: ChapterBlock[]; index: number };

/**
 * Renders stored chapter blocks as clean prose. This is the public reader:
 * it never imports the editor (TipTap stays in the CMS bundle only).
 * Consecutive redacted blocks become one "declassify" panel (native <details>).
 */
export function ChapterProse({ blocks }: { blocks: ChapterBlock[] }) {
  const groups: Group[] = [];
  blocks.forEach((block, index) => {
    const redacted = block.type !== "sceneBreak" && block.redacted === true;
    const last = groups[groups.length - 1];
    if (redacted && last?.kind === "redacted") {
      last.blocks.push(block);
    } else if (redacted) {
      groups.push({ kind: "redacted", blocks: [block], index });
    } else {
      groups.push({ kind: "block", block, index });
    }
  });

  return (
    <div className="reader-prose" data-reader-progress-target>
      {groups.map((group) =>
        group.kind === "redacted" ? (
          <details className="redacted" key={group.index}>
            <summary>
              <span className="redacted-label">
                [REDACTED: explicit scene. <u>Click to declassify</u>]
              </span>
              <span className="redacted-bars" aria-hidden="true">
                {group.blocks.map((block, index) => (
                  <span key={index} className="redacted-para">
                    {barsFor(blockLength(block)).map((width, line) => (
                      <span key={line} className="redacted-bar" style={{ width: `${width}%` }} />
                    ))}
                  </span>
                ))}
              </span>
            </summary>
            <div className="redacted-body">
              {group.blocks.map((block, index) => renderBlock(block, index))}
              <p className="redacted-close-hint" aria-hidden="true">
                click the label above to redact again
              </p>
            </div>
          </details>
        ) : (
          renderBlock(group.block, group.index)
        ),
      )}
    </div>
  );
}

function renderBlock(block: ChapterBlock, key: number) {
  if (block.type === "paragraph") {
    return <p key={key}>{renderSpans(block.spans, block.text)}</p>;
  }
  if (block.type === "blockquote") {
    return (
      <blockquote key={key}>
        <p>{renderSpans(block.spans, block.text)}</p>
      </blockquote>
    );
  }
  return (
    <div key={key} className="scene-break" role="separator" aria-label="Scene break">
      <span aria-hidden="true" />
      <span aria-hidden="true" />
      <span aria-hidden="true" />
    </div>
  );
}

function blockLength(block: ChapterBlock) {
  return block.type === "sceneBreak" ? 0 : block.text.length;
}

/** Roughly one bar per ~90 characters, last line shorter; deterministic widths. */
function barsFor(length: number) {
  const lines = Math.max(1, Math.min(8, Math.ceil(length / 90)));
  return Array.from({ length: lines }, (_, line) =>
    line === lines - 1 ? 35 + ((length * 7 + line * 13) % 45) : 88 + ((length + line * 5) % 12),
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
