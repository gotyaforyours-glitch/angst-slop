import Link from "next/link";
import { Fragment } from "react";

export type Crumb = { label: string; href?: string };

type CmsTopbarProps = {
  title: string;
  /** Optional trail shown above the title, e.g. Stories / All the Rooms. */
  crumbs?: Crumb[];
  /** Page-level actions, right-aligned (buttons, links). */
  actions?: React.ReactNode;
};

/**
 * Sticky page header inside the CMS main column. Each route renders its own so
 * the title and primary action travel with the page rather than the shell.
 */
export function CmsTopbar({ title, crumbs, actions }: CmsTopbarProps) {
  return (
    <div className="cms-topbar">
      <div className="cms-topbar-titles">
        {crumbs && crumbs.length > 0 ? (
          <nav className="cms-eyebrow" aria-label="Breadcrumb">
            {crumbs.map((crumb, index) => (
              <Fragment key={`${crumb.label}-${index}`}>
                {index > 0 ? (
                  <span className="cms-eyebrow-sep" aria-hidden="true">
                    /
                  </span>
                ) : null}
                {crumb.href ? (
                  <Link href={crumb.href}>{crumb.label}</Link>
                ) : (
                  <span>{crumb.label}</span>
                )}
              </Fragment>
            ))}
          </nav>
        ) : null}
        <h1 className="cms-topbar-title">{title}</h1>
      </div>
      {actions ? <div className="cms-topbar-actions">{actions}</div> : null}
    </div>
  );
}
