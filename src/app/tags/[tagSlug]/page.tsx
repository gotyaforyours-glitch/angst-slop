import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StoryRow } from "@/components/story-card";
import { EmptyState } from "@/components/empty-state";
import { getTagContent, type TagKind } from "@/lib/content";
import { missingPublicMetadata, publicMetadata } from "@/lib/metadata";

export const dynamic = "force-dynamic";

const KIND_LABEL: Record<TagKind, string> = {
  genre: "Genre",
  trope: "Trope",
  warning: "Content warning",
};

type Params = { params: Promise<{ tagSlug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { tagSlug } = await params;
  const content = await getTagContent(tagSlug);
  if (!content) {
    return missingPublicMetadata("Tag not found");
  }
  const { tag } = content;
  return publicMetadata({
    title: tag.label,
    path: `/tags/${tag.slug}`,
    description:
      tag.note ?? `Stories tagged ${tag.label.toLowerCase()} in the archive.`,
  });
}

export default async function TagPage({ params }: Params) {
  const { tagSlug } = await params;
  const content = await getTagContent(tagSlug);
  if (!content) {
    notFound();
  }

  const { tag, stories } = content;
  const kindLabel = KIND_LABEL[tag.kind];

  return (
    <main className="page-frame">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link href="/tags">Tags</Link>
        <span className="breadcrumb-sep" aria-hidden="true">
          /
        </span>
        <span>{tag.label}</span>
      </nav>

      <header className="page-header">
        <p className="page-eyebrow">{kindLabel}</p>
        <h1 className="page-title">{tag.label}</h1>
        <p className="page-copy">
          {tag.note ??
            `${stories.length} ${
              stories.length === 1 ? "story" : "stories"
            } in the archive ${
              stories.length === 1 ? "carries" : "carry"
            } this ${kindLabel.toLowerCase()}.`}
        </p>
      </header>

      {stories.length > 0 ? (
        <div className="story-list">
          {stories.map((story) => (
            <StoryRow key={story.slug} story={story} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="Nothing here yet"
          action={{ href: "/tags", label: "Back to all tags" }}
        >
          No published story carries this {kindLabel.toLowerCase()} right now.
          It stays in the catalog so the archive is clear about what it tracks.
        </EmptyState>
      )}
    </main>
  );
}
