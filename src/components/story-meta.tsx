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
export function TagList({ tags, asText = false }: TagListProps) {
  if (tags.length === 0) {
    return null;
  }

  return (
    <div className="tag-row">
      {tags.map((tag) => {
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
    </div>
  );
}
