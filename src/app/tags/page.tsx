import type { Metadata } from "next";
import Link from "next/link";
import { getTagsContent, type TagWithCount } from "@/lib/content";
import { publicMetadata } from "@/lib/metadata";

export const dynamic = "force-dynamic";

export const metadata: Metadata = publicMetadata({
  title: "Tags",
  path: "/tags",
  description:
    "Browse the archive by genre, trope, and content warning. Content warnings are listed in full so you can read with informed choices.",
});

type Group = {
  id: string;
  heading: string;
  tags: TagWithCount[];
};

export default async function TagsPage() {
  // Genres and tropes appear when they are in use; the content-warning
  // vocabulary is shown in full so readers can see what the archive flags.
  const { genres, tropes, warnings } = await getTagsContent();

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
                const isWarning = tag.kind === "warning";
                return (
                  <Link
                    key={tag.slug}
                    className={`tag-chip${isWarning ? " tag-warning" : ""}`}
                    href={`/tags/${tag.slug}`}
                  >
                    {tag.label}
                    <span className="tag-count">{tag.storyCount}</span>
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
