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
    }
  | {
      type: "blockquote";
      text: string;
      spans?: RichTextSpan[];
    }
  | {
      type: "sceneBreak";
    };

type TiptapMark = {
  type?: string;
};

type TiptapNode = {
  type?: string;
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

      const content = spansFromBlock(block).map((span) => ({
        type: "text",
        text: span.text,
        marks: span.marks?.map((mark) => ({ type: mark })),
      }));

      if (block.type === "blockquote") {
        return {
          type: "blockquote",
          content: [{ type: "paragraph", content }],
        };
      }

      return { type: "paragraph", content };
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
    return text.trim() ? [{ type: "blockquote", text, spans }] : [];
  }

  if (node.type === "paragraph" || node.type === "heading") {
    const spans = collectSpans(node);
    const text = spans.map((span) => span.text).join("");
    return text.trim() ? [{ type: "paragraph", text, spans }] : [];
  }

  return (node.content ?? []).flatMap((child) => serializeTopLevelNode(child));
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
