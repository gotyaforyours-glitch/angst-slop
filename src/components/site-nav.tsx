"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/", label: "Latest", short: "new" },
  { href: "/tags", label: "Tags", short: "tags" },
  { href: "/ongoing", label: "Ongoing", short: "open" },
  { href: "/completed", label: "Completed", short: "done" },
  { href: "/series", label: "Series", short: "series" },
];

export function SiteNav() {
  const pathname = usePathname();

  return (
    <nav className="primary-nav" aria-label="Browse the archive">
      {navItems.map((item, index) => {
        const active =
          item.href === "/"
            ? pathname === "/"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`nav-link${active ? " is-active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            <span className="nav-num" aria-hidden="true">
              {String(index + 1).padStart(3, "0")}
            </span>
            <span className="nav-label">{item.label}</span>
            <span className="nav-label-short" aria-hidden="true">
              {item.short}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
