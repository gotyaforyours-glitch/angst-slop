import type { HTMLAttributes } from "react";

const STATUS_LABEL: Record<string, string> = {
  draft: "Draft",
  scheduled: "Scheduled",
  published: "Published",
  ongoing: "Ongoing",
  completed: "Completed",
  visible: "Visible",
  hidden: "Hidden",
  deleted: "Deleted",
  archived: "Archived",
  genre: "Genre",
  trope: "Trope",
  warning: "Warning",
};

/**
 * Status pill shared across every CMS list. The leading dot encodes state:
 * filled indigo = live, hollow indigo = scheduled, muted = draft, hollow muted
 * = hidden/archived. Drafts and scheduled chapters stay visually distinct so a
 * private item is never mistaken for a public one.
 */
type CmsStatusProps = HTMLAttributes<HTMLSpanElement> & {
  status: string;
  cellLabel?: string;
};

export function CmsStatus({
  status,
  cellLabel,
  className,
  ...spanProps
}: CmsStatusProps) {
  return (
    <span
      {...spanProps}
      className={`cms-status is-${status}${className ? ` ${className}` : ""}`}
      data-cell={cellLabel}
    >
      <span className="cms-status-dot" aria-hidden="true" />
      <span className="cms-status-text">{STATUS_LABEL[status] ?? status}</span>
    </span>
  );
}
