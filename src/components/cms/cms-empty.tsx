import Link from "next/link";
import { PageGlyph } from "@/components/icons";

type EmptyAction = {
  href: string;
  label: string;
  primary?: boolean;
};

type CmsEmptyProps = {
  title: string;
  children: React.ReactNode;
  actions?: EmptyAction[];
};

/**
 * Practical empty state. Left-aligned and instructional rather than a centered
 * decorative card: it tells the author the next useful action for a new
 * archive instead of just saying "nothing here".
 */
export function CmsEmpty({ title, children, actions }: CmsEmptyProps) {
  return (
    <div className="cms-empty">
      <PageGlyph size={32} className="cms-empty-glyph" />
      <p className="cms-empty-title">{title}</p>
      <p className="cms-empty-copy">{children}</p>
      {actions && actions.length > 0 ? (
        <div className="cms-empty-actions">
          {actions.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className={`cms-btn${action.primary ? " is-primary" : ""}`}
            >
              {action.label}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}
