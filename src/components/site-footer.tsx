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
          <span className="footer-name">Angst Slop</span>
          <p className="footer-note">
            A quiet archive of original angst fiction. No accounts, no comments,
            no ratings. Only the stories and the time it takes to read them.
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
