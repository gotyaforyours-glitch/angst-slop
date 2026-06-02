import { describe, expect, it } from "vitest";
import {
  blocksToTiptapDocument,
  countSerializedWords,
  serializeTiptapDocument,
} from "./chapter-serialization";

describe("chapter serialization", () => {
  it("preserves bold and italic text marks", () => {
    const blocks = serializeTiptapDocument({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Plain " },
            { type: "text", text: "bold", marks: [{ type: "bold" }] },
            { type: "text", text: " and " },
            {
              type: "text",
              text: "both",
              marks: [{ type: "italic" }, { type: "bold" }],
            },
          ],
        },
      ],
    });

    expect(blocks).toEqual([
      {
        type: "paragraph",
        text: "Plain bold and both",
        spans: [
          { text: "Plain " },
          { text: "bold", marks: ["bold"] },
          { text: " and " },
          { text: "both", marks: ["bold", "italic"] },
        ],
      },
    ]);
  });

  it("serializes blockquotes and scene breaks into ordered blocks", () => {
    const blocks = serializeTiptapDocument({
      type: "doc",
      content: [
        { type: "horizontalRule" },
        {
          type: "blockquote",
          content: [
            {
              type: "paragraph",
              content: [{ type: "text", text: "Quoted line" }],
            },
          ],
        },
      ],
    });

    expect(blocks).toEqual([
      { type: "sceneBreak" },
      {
        type: "blockquote",
        text: "Quoted line",
        spans: [{ text: "Quoted line" }],
      },
    ]);
  });

  it("round-trips stored blocks back into TipTap JSON", () => {
    const document = blocksToTiptapDocument([
      {
        type: "paragraph",
        text: "Three marked words",
        spans: [
          { text: "Three " },
          { text: "marked", marks: ["italic"] },
          { text: " words" },
        ],
      },
    ]);

    expect(document.content[0]).toMatchObject({
      type: "paragraph",
      content: [
        { type: "text", text: "Three " },
        { type: "text", text: "marked", marks: [{ type: "italic" }] },
        { type: "text", text: " words" },
      ],
    });
    expect(countSerializedWords(serializeTiptapDocument(document))).toBe(3);
  });
});
