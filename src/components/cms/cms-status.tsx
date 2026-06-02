const STATUS_LABEL: Record<string, string> = {
  draft: "Draft",
  scheduled: "Scheduled",
  published: "Published",
  ongoing: "Ongoing",
  completed: "Completed",
  hidden: "Hidden",
  archived: "Archived",
};

/**
 * Status pill shared across every CMS list. The leading dot encodes state:
 * filled indigo = live, hollow indigo = scheduled, muted = draft, hollow muted
 * = hidden/archived. Drafts and scheduled chapters stay visually distinct so a
 * private item is never mistaken for a public one.
 */
export function CmsStatus({ status }: { status: string }) {
  return (
    <span className={`cms-status is-${status}`}>
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}
