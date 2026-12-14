import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StoryRow } from "@/components/story-card";
import { EmptyState } from "@/components/empty-state";
import { SeriesComments } from "@/components/story-comments";
import { AuthorNote } from "@/components/author-note";
import { getSeriesContent } from "@/lib/content";
import { missingPublicMetadata, publicMetadata } from "@/lib/metadata";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ seriesSlug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { seriesSlug } = await params;
  const series = await getSeriesContent(seriesSlug);
  if (!series) {
    return missingPublicMetadata("Series not found");
  }
  return publicMetadata({
    title: series.title,
    path: `/series/${series.slug}`,
    description: series.summary,
  });
}

export default async function SeriesPage({ params }: Params) {
  const { seriesSlug } = await params;
  const series = await getSeriesContent(seriesSlug);
  if (!series) {
    notFound();
  }

  const stories = series.stories;

  return (
    <main className="page-frame">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link href="/series">Series</Link>
        <span className="breadcrumb-sep" aria-hidden="true">
          /
        </span>
        <span>{series.title}</span>
      </nav>

      <header className="page-header">
        <p className="page-eyebrow">Series</p>
        <h1 className="page-title">{series.title}</h1>
        <p className="page-copy">{series.summary}</p>
      </header>

      <div className="page-author-note">
        <AuthorNote text={series.authorNote} />
      </div>

      {stories.length > 0 ? (
        <div className="story-list">
          {stories.map((story) => (
            <StoryRow key={story.slug} story={story} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No published stories yet"
          action={{ href: "/series", label: "Back to all series" }}
        >
          This collection does not have any published stories at the moment.
          Check back as it grows.
        </EmptyState>
      )}

      <SeriesComments seriesSlug={series.slug} comments={series.comments} />
    </main>
  );
}
