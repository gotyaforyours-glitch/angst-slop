import { describe, expect, it } from "vitest";
import { shouldUseSampleArchive, type PublicArchive } from "./content";

describe("public archive fallback policy", () => {
  const emptyArchive: PublicArchive = {
    source: "convex",
    tags: [],
    series: [],
    stories: [],
    socialAccounts: [],
  };

  it("uses sample content for empty Convex archives", () => {
    expect(shouldUseSampleArchive(emptyArchive)).toBe(true);
  });

  it("keeps sample content for partial Convex archives without public stories", () => {
    expect(
      shouldUseSampleArchive({
        ...emptyArchive,
        tags: [{ slug: "grief", label: "Grief", kind: "warning" }],
        series: [
          {
            slug: "seeded-series",
            title: "Seeded series",
            summary: "Metadata exists before public stories.",
            position: 1,
          },
        ],
      }),
    ).toBe(true);
  });

  it("uses Convex content once at least one public story exists", () => {
    expect(
      shouldUseSampleArchive({
        ...emptyArchive,
        stories: [
          {
            slug: "public-story",
            title: "Public story",
            synopsis: "Published content exists.",
            status: "ongoing",
            featured: false,
            tagSlugs: [],
            warningSlugs: [],
            updatedAt: "2026-06-03T00:00:00.000Z",
            chapters: [],
            tags: [],
            warnings: [],
          },
        ],
      }),
    ).toBe(false);
  });
});
