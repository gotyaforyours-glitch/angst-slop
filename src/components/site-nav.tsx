"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/", label: "Latest" },
  { href: "/tags", label: "Tags" },
  { href: "/ongoing", label: "Ongoing" },
  { href: "/completed", label: "Completed" },
  { href: "/series", label: "Series" },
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
          </Link>
        );
      })}
    </nav>
  );
}
