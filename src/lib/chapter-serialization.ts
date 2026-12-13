export type TextMark = "bold" | "italic";

export type RichTextSpan = {
  text: string;
  marks?: TextMark[];
};

export type SerializedChapterBlock =
  | {
      type: "paragraph";
      text: string;
      spans?: RichTextSpan[];
      redacted?: boolean;
    }
  | {
      type: "blockquote";
      text: string;
      spans?: RichTextSpan[];
      redacted?: boolean;
    }
  | {
      type: "sceneBreak";
    };

type TiptapMark = {
  type?: string;
};

type TiptapNode = {
  type?: string;
  attrs?: { redacted?: boolean | null } & Record<string, unknown>;
  text?: string;
  marks?: TiptapMark[];
  content?: TiptapNode[];
};

const TEXT_MARK_ORDER: TextMark[] = ["bold", "italic"];

export function serializeTiptapDocument(
  document: TiptapNode | null | undefined,
): SerializedChapterBlock[] {
  const nodes = document?.type === "doc" ? document.content ?? [] : [document];

  return nodes
    .flatMap((node) => serializeTopLevelNode(node))
    .filter((block): block is SerializedChapterBlock => Boolean(block));
}

export function blocksToTiptapDocument(blocks: SerializedChapterBlock[]) {
  return {
    type: "doc",
    content: blocks.map((block) => {
      if (block.type === "sceneBreak") {
        return { type: "horizontalRule" };
      }

      const attrs = block.redacted ? { redacted: true } : undefined;
      const content = spansFromBlock(block).map((span) => ({
        type: "text",
        text: span.text,
        marks: span.marks?.map((mark) => ({ type: mark })),
      }));

      if (block.type === "blockquote") {
        return {
          type: "blockquote",
          content: [{ type: "paragraph", attrs, content }],
        };
      }

      return { type: "paragraph", attrs, content };
    }),
  };
}

export function chapterBlockText(block: SerializedChapterBlock) {
  if (block.type === "sceneBreak") {
    return "";
  }
  return spansFromBlock(block)
    .map((span) => span.text)
    .join("");
}

export function countSerializedWords(blocks: SerializedChapterBlock[]) {
  const text = blocks.map(chapterBlockText).join(" ").trim();
  return text.length === 0 ? 0 : text.split(/\s+/).length;
}

function serializeTopLevelNode(
  node: TiptapNode | null | undefined,
): SerializedChapterBlock[] {
  if (!node) {
    return [];
  }

  if (node.type === "horizontalRule") {
    return [{ type: "sceneBreak" }];
  }

  if (node.type === "blockquote") {
    const spans = collectSpans(node);
    const text = spans.map((span) => span.text).join("");
    const redacted = isRedacted(node);
    return text.trim() ? [{ type: "blockquote", text, spans, ...(redacted ? { redacted } : {}) }] : [];
  }

  if (node.type === "paragraph" || node.type === "heading") {
    const spans = collectSpans(node);
    const text = spans.map((span) => span.text).join("");
    const redacted = isRedacted(node);
    return text.trim() ? [{ type: "paragraph", text, spans, ...(redacted ? { redacted } : {}) }] : [];
  }

  return (node.content ?? []).flatMap((child) => serializeTopLevelNode(child));
}

function isRedacted(node: TiptapNode): boolean {
  if (node.attrs?.redacted === true) return true;
  return (node.content ?? []).some(
    (child) => child.type === "paragraph" && child.attrs?.redacted === true,
  );
}

function collectSpans(node: TiptapNode): RichTextSpan[] {
  const spans: RichTextSpan[] = [];

  function visit(current: TiptapNode) {
    if (typeof current.text === "string") {
      pushSpan(spans, {
        text: current.text,
        marks: normalizeMarks(current.marks),
      });
      return;
    }

    if (current.type === "hardBreak") {
      pushSpan(spans, { text: "\n" });
      return;
    }

    for (const child of current.content ?? []) {
      visit(child);
    }
  }

  visit(node);
  return spans;
}

function pushSpan(spans: RichTextSpan[], span: RichTextSpan) {
  if (span.text.length === 0) {
    return;
  }
  const previous = spans.at(-1);
  if (previous && sameMarks(previous.marks, span.marks)) {
    previous.text += span.text;
    return;
  }
  spans.push(span.marks?.length ? span : { text: span.text });
}

function normalizeMarks(marks: TiptapMark[] | undefined) {
  const markSet = new Set(
    marks
      ?.map((mark) => mark.type)
      .filter((mark): mark is TextMark =>
        mark === "bold" || mark === "italic",
      ),
  );
  const normalized = TEXT_MARK_ORDER.filter((mark) => markSet.has(mark));
  return normalized.length > 0 ? normalized : undefined;
}

function sameMarks(first: TextMark[] | undefined, second: TextMark[] | undefined) {
  const left = first ?? [];
  const right = second ?? [];
  return left.length === right.length && left.every((mark, index) => mark === right[index]);
}

function spansFromBlock(
  block: Exclude<SerializedChapterBlock, { type: "sceneBreak" }>,
) {
  return block.spans?.length ? block.spans : [{ text: block.text }];
}
