import Link from "next/link";
import type { PublicSocialAccount } from "@/lib/content";

const footerLinks = [
  { href: "/", label: "Latest" },
  { href: "/tags", label: "Tags" },
  { href: "/ongoing", label: "Ongoing" },
  { href: "/completed", label: "Completed" },
  { href: "/series", label: "Series" },
];

export function SiteFooter({
  socialAccounts = [],
}: {
  socialAccounts?: PublicSocialAccount[];
}) {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="footer-block">
          <span className="footer-name">sorecandy</span>
          <p className="footer-note">
            A haunted letterbox for melancholic light novels, unsent letters,
            fractured romance, salt air, and sweetness sharp enough to hurt.
          </p>
        </div>
        <nav className="footer-nav" aria-label="Archive sections">
          {footerLinks.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
        </nav>
        {socialAccounts.length > 0 ? (
          <nav className="footer-social" aria-label="Social accounts">
            <span className="footer-social-title">Connect</span>
            <div className="footer-social-links">
              {socialAccounts.map((account) => (
                <a
                  key={`${account.platform}-${account.url}`}
                  href={account.url}
                  target="_blank"
                  rel="me noreferrer"
                >
                  <span>{account.label}</span>
                  {account.handle ? <small>{account.handle}</small> : null}
                </a>
              ))}
            </div>
          </nav>
        ) : null}
      </div>
    </footer>
  );
}
