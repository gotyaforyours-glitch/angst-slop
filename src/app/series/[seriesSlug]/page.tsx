import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StoryRow } from "@/components/story-card";
import { EmptyState } from "@/components/empty-state";
import { getSeries, getStoriesBySeries } from "@/lib/sample-content";

type Params = { params: Promise<{ seriesSlug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { seriesSlug } = await params;
  const series = getSeries(seriesSlug);
  if (!series) {
    return { title: "Series not found" };
  }
  return {
    title: series.title,
    description: series.summary,
  };
}

export default async function SeriesPage({ params }: Params) {
  const { seriesSlug } = await params;
  const series = getSeries(seriesSlug);
  if (!series) {
    notFound();
  }

  const stories = getStoriesBySeries(seriesSlug);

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
    </main>
  );
}
