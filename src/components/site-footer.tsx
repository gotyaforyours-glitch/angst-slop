import Link from "next/link";

const footerLinks = [
  { href: "/", label: "Latest" },
  { href: "/tags", label: "Tags" },
  { href: "/ongoing", label: "Ongoing" },
  { href: "/completed", label: "Completed" },
  { href: "/series", label: "Series" },
];

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="footer-block">
          <span className="footer-name">Unchi</span>
          <p className="footer-note">
            A tiny dump of adult angst erotica. No accounts, no comments, no
            ratings. Just BL, cucking, threesomes, and feelings with poor
            boundaries.
          </p>
        </div>
        <nav className="footer-nav" aria-label="Archive sections">
          {footerLinks.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
