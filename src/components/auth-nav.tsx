import Link from "next/link";

export function AuthNav() {
  return (
    <div className="auth-nav" aria-label="Account">
      <Link className="nav-link auth-action is-primary" href="/admin">
        Login
      </Link>
    </div>
  );
}
