import type { Metadata } from "next";
import { SeriesCard } from "@/components/series-card";
import { EmptyState } from "@/components/empty-state";
import { getSeriesIndexContent } from "@/lib/content";
import { publicMetadata } from "@/lib/metadata";

export const dynamic = "force-dynamic";

export const metadata: Metadata = publicMetadata({
  title: "Series",
  path: "/series",
  description:
    "Collections of linked stories that share a world, a house, or a thread of grief.",
});

export default async function SeriesIndexPage() {
  const allSeries = await getSeriesIndexContent();

  return (
    <main className="page-frame">
      <header className="page-header">
        <h1 className="page-title">Series</h1>
        <p className="page-copy">
          Collections of linked stories that share a world, a house, or a single
          thread pulled through several lives.
        </p>
      </header>

      {allSeries.length > 0 ? (
        <div className="series-grid">
          {allSeries.map((series) => (
            <SeriesCard key={series.slug} series={series} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No series yet"
          action={{ href: "/", label: "Read the latest stories" }}
        >
          Stories have not been grouped into collections yet. They are all
          waiting on the main archive.
        </EmptyState>
      )}
    </main>
  );
}
