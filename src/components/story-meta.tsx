import Link from "next/link";
import { getTag, type StoryStatus } from "@/lib/sample-content";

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
  slugs: string[];
  /** Render plain spans instead of links (links are the default). */
  asText?: boolean;
};

/** Resolve slugs to tags and render them, styling warnings in rose. */
export function TagList({ slugs, asText = false }: TagListProps) {
  const resolved = slugs
    .map((slug) => getTag(slug))
    .filter((tag): tag is NonNullable<typeof tag> => Boolean(tag));

  if (resolved.length === 0) {
    return null;
  }

  return (
    <div className="tag-row">
      {resolved.map((tag) => {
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
