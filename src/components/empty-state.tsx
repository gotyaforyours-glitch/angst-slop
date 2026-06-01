import Link from "next/link";
import { PageGlyph } from "./icons";

type EmptyStateProps = {
  title: string;
  children: React.ReactNode;
  action?: { href: string; label: string };
};

export function EmptyState({ title, children, action }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <PageGlyph className="empty-state-glyph" />
      <p className="empty-state-title">{title}</p>
      <p className="empty-state-copy">{children}</p>
      {action ? (
        <Link className="button" href={action.href}>
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}
