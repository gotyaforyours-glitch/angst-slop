import Link from "next/link";
import { CmsStatus } from "./cms-status";
import type { CmsStory } from "@/lib/cms-types";
import { formatDate } from "@/lib/format";

/** Shared story worklist, used on the dashboard and the Stories index. */
export function StoriesRows({ stories }: { stories: CmsStory[] }) {
  return (
    <div className="cms-rows cms-rows--stories">
      <div className="cms-rows__head">
        <span>Story</span>
        <span>Chapters</span>
        <span>Status</span>
        <span>Updated</span>
        <span className="cms-rowhead-end">Manage</span>
      </div>
      {stories.map((story) => (
        <div className="cms-rows__row" key={story.id}>
          <div className="cms-c-title">
            <Link className="cms-c-titlelink" href={`/admin/stories/${story.slug}`}>
              {story.title}
            </Link>
            <div className="cms-c-sub">
              {story.seriesTitle ? (
                <>
                  <Link href={`/admin/series/${story.seriesSlug}`}>
                    {story.seriesTitle}
                  </Link>
                  <span className="meta-sep" aria-hidden="true">
                    /
                  </span>
                </>
              ) : null}
              <span>{story.featured ? "Featured" : "Not featured"}</span>
            </div>
          </div>
          <div className="cms-c-counts" data-cell="Chapters">
            <span>
              <b>{story.counts.published}</b> published
            </span>
            {story.counts.draft > 0 ? (
              <span>{story.counts.draft} draft</span>
            ) : null}
            {story.counts.scheduled > 0 ? (
              <span>{story.counts.scheduled} scheduled</span>
            ) : null}
          </div>
          <CmsStatus status={story.status} cellLabel="Status" />
          <span className="cms-c-muted" data-cell="Updated">
            {formatDate(story.updatedAt)}
          </span>
          <div className="cms-c-actions">
            <Link
              className="cms-btn is-ghost is-sm"
              href={`/admin/stories/${story.slug}/chapters`}
            >
              Chapters
            </Link>
            <Link className="cms-btn is-sm" href={`/admin/stories/${story.slug}`}>
              Edit
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}
