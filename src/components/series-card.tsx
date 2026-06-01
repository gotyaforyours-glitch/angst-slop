import Link from "next/link";
import { getStoriesBySeries, type Series } from "@/lib/sample-content";

/** Series panel: title, summary, story count, and a glimpse of its stories. */
export function SeriesCard({ series }: { series: Series }) {
  const stories = getStoriesBySeries(series.slug);
  const href = `/series/${series.slug}`;
  const preview = stories.slice(0, 3);

  return (
    <article className="series-card">
      <h3 className="card-heading">
        <Link className="story-title-link" href={href}>
          {series.title}
        </Link>
      </h3>
      <p className="series-card-summary">{series.summary}</p>
      {preview.length > 0 ? (
        <ul className="series-card-list">
          {preview.map((story) => (
            <li key={story.slug}>{story.title}</li>
          ))}
        </ul>
      ) : null}
      <Link className="text-link" href={href}>
        {stories.length} {stories.length === 1 ? "story" : "stories"}
      </Link>
    </article>
  );
}
