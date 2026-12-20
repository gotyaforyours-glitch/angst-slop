"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconConnect,
  IconDashboard,
  IconDrafts,
  IconEye,
  IconQuote,
  IconStories,
  IconTags,
} from "./cms-icons";

type NavItem = {
  href: string;
  label: string;
  icon: (props: { className?: string }) => React.ReactNode;
  /** Live count badge for triage queues. */
  countKey?: "drafts" | "comments";
  /** Extra route prefixes that should light this item up. */
  also?: string[];
  exact?: boolean;
};

type NavGroup = { label: string; items: NavItem[] };

/*
 * Story-first navigation: stories are the home base, series are shelves shown
 * inside Stories, and chapters are only ever reached through their story.
 * Drafts and Scheduled are filters on the Stories page, not separate places.
 */
const groups: NavGroup[] = [
  {
    label: "Write",
    items: [
      { href: "/admin", label: "Home", icon: IconDashboard, exact: true },
      {
        href: "/admin/stories",
        label: "Stories",
        icon: IconStories,
        countKey: "drafts",
        also: ["/admin/series", "/admin/chapters", "/admin/drafts", "/admin/scheduled"],
      },
    ],
  },
  {
    label: "Archive",
    items: [
      { href: "/admin/tags", label: "Tags", icon: IconTags },
      {
        href: "/admin/comments",
        label: "Comments",
        icon: IconQuote,
        countKey: "comments",
      },
      { href: "/admin/stats", label: "Stats", icon: IconEye },
      { href: "/admin/bulletin", label: "Bulletin", icon: IconDrafts },
      { href: "/admin/social", label: "Social links", icon: IconConnect },
    ],
  },
];

export type NavCounts = { drafts: number; scheduled: number; comments: number };

function matches(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function CmsNav({
  counts,
  pathname: pathnameOverride,
}: {
  counts: NavCounts;
  /** For design previews only; normally read from the router. */
  pathname?: string;
}) {
  const routerPathname = usePathname();
  const pathname = pathnameOverride ?? routerPathname;

  return (
    <nav className="cms-nav" aria-label="Author workspace">
      {groups.map((group) => (
        <div key={group.label} role="group" aria-label={group.label}>
          <p className="cms-nav-group">{group.label}</p>
          {group.items.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : matches(pathname, item.href) ||
                (item.also ?? []).some((prefix) => matches(pathname, prefix));
            const count = item.countKey ? counts[item.countKey] : 0;
            const Icon = item.icon;
            const countLabel =
              item.countKey === "drafts" ? "draft chapters" : "comments to review";
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`cms-nav-link${active ? " is-active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                <Icon />
                <span className="cms-nav-label">{item.label}</span>
                {item.countKey && count > 0 ? (
                  <span
                    className="cms-nav-count"
                    aria-label={`${count} ${countLabel}`}
                    title={`${count} ${countLabel}`}
                  >
                    {count}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
