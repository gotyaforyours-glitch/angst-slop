import type { Metadata } from "next";
import Link from "next/link";
import { getTagsByKind, getTagStoryCount, type Tag } from "@/lib/sample-content";

export const metadata: Metadata = {
  title: "Tags",
  description:
    "Browse the archive by genre, trope, and content warning. Content warnings are listed in full so you can read with informed choices.",
};

type Group = {
  id: string;
  heading: string;
  tags: Tag[];
};

export default function TagsPage() {
  // Genres and tropes appear when they are in use; the content-warning
  // vocabulary is shown in full so readers can see what the archive flags.
  const genres = getTagsByKind("genre").filter(
    (tag) => getTagStoryCount(tag.slug) > 0,
  );
  const tropes = getTagsByKind("trope").filter(
    (tag) => getTagStoryCount(tag.slug) > 0,
  );
  const warnings = getTagsByKind("warning");

  const groups: Group[] = [
    { id: "genres", heading: "Genres", tags: genres },
    { id: "tropes", heading: "Tropes", tags: tropes },
    { id: "warnings", heading: "Content warnings", tags: warnings },
  ].filter((group) => group.tags.length > 0);

  return (
    <main className="page-frame">
      <header className="page-header">
        <h1 className="page-title">Tags</h1>
        <p className="page-copy">
          Browse by genre, trope, and content warning. Warnings are listed in
          full, including ones no current story carries, so the archive is honest
          about what it flags.
        </p>
      </header>

      <div className="tag-catalog">
        {groups.map((group) => (
          <section
            className="tag-group"
            key={group.id}
            aria-labelledby={`tag-group-${group.id}`}
          >
            <h2 className="section-title" id={`tag-group-${group.id}`}>
              {group.heading}
            </h2>
            <div className="tag-cloud">
              {group.tags.map((tag) => {
                const count = getTagStoryCount(tag.slug);
                const isWarning = tag.kind === "warning";
                return (
                  <Link
                    key={tag.slug}
                    className={`tag-chip${isWarning ? " tag-warning" : ""}`}
                    href={`/tags/${tag.slug}`}
                  >
                    {tag.label}
                    <span className="tag-count">{count}</span>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
