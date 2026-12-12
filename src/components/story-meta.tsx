import Link from "next/link";
import type { StoryStatus, Tag } from "@/lib/content";

const STATUS_LABEL: Record<string, string> = {
  ongoing: "Ongoing",
  completed: "Completed",
  draft: "Draft",
  hidden: "Hidden",
};

export function StatusBadge({ status }: { status: StoryStatus }) {
  return (
    <span className={`status status-${status}`}>
      <span className="status-dot" aria-hidden="true" />
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

type TagListProps = {
  tags: Tag[];
  /** Render plain spans instead of links (links are the default). */
  asText?: boolean;
};

/** Render tags, styling warnings in rose. */
export function TagList({
  tags,
  asText = false,
  limit,
  moreHref,
}: TagListProps & { limit?: number; moreHref?: string }) {
  if (tags.length === 0) {
    return null;
  }

  // Content warnings are never hidden behind "+more"; only genre/trope tags
  // count toward the limit.
  const warnings = tags.filter((tag) => tag.kind === "warning");
  const regular = tags.filter((tag) => tag.kind !== "warning");
  const shown =
    limit === undefined ? tags : [...regular.slice(0, limit), ...warnings];
  const hidden = limit === undefined ? 0 : Math.max(0, regular.length - limit);

  return (
    <div className="tag-row">
      {shown.map((tag) => {
        const className = `tag${tag.kind === "warning" ? " tag-warning" : ""}`;
        if (asText) {
          return (
            <span className={className} key={tag.slug}>
              {tag.label}
            </span>
          );
        }
        return (
          <Link className={className} href={`/tags/${tag.slug}`} key={tag.slug}>
            {tag.label}
          </Link>
        );
      })}
      {hidden > 0 ? (
        moreHref ? (
          <Link className="tag tag-more" href={moreHref}>
            +{hidden} more
          </Link>
        ) : (
          <span className="tag tag-more">+{hidden} more</span>
        )
      ) : null}
    </div>
  );
}
