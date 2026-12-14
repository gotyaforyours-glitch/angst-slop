import Link from "next/link";
import type { ReactNode } from "react";
import type { PublicBulletinPost } from "@/lib/content";
import { formatDateCompact } from "@/lib/format";

/** Tiny inline formatter: **bold** and *italic*; blank line = new paragraph. */
function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\*(?!\s)(.+?)(?<!\s)\*/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = re.exec(text))) {
    if (match.index > last) out.push(text.slice(last, match.index));
    out.push(match[1] ? <strong key={key++}>{match[1]}</strong> : <em key={key++}>{match[2]}</em>);
    last = match.index + match[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function NoteText({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/\n\s*\n/)
        .map((para) => para.trim())
        .filter(Boolean)
        .map((para, index) => (
          <p key={index}>
            {para.split("\n").map((line, i, all) => (
              <span key={i}>
                {inline(line)}
                {i < all.length - 1 ? <br /> : null}
              </span>
            ))}
          </p>
        ))}
    </>
  );
}

export function AuthorNote({ text }: { text?: string }) {
  if (!text || !text.trim()) return null;
  return (
    <aside className="author-note" aria-label="From the author">
      <p className="author-note-label">✎ From the author</p>
      <div className="author-note-body">
        <NoteText text={text} />
      </div>
    </aside>
  );
}

export function BulletinPost({ post, full = false }: { post: PublicBulletinPost; full?: boolean }) {
  return (
    <article className={`bulletin-post${full ? " is-full" : ""}${post.body.length > 320 ? " is-long" : ""}`} id={`note-${post.id}`}>
      <p className="bulletin-date">
        {post.pinned ? <span className="bulletin-pin" aria-label="Pinned">📌</span> : null}
        {formatDateCompact(post.createdAt)}
      </p>
      {post.title ? <h3 className="bulletin-title">{post.title}</h3> : null}
      <div className="bulletin-body">
        <NoteText text={post.body} />
      </div>
    </article>
  );
}

export function orderBulletin(posts: PublicBulletinPost[]) {
  return [...posts].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt),
  );
}

export function BulletinBoard({ posts }: { posts: PublicBulletinPost[] }) {
  const ordered = orderBulletin(posts);
  if (ordered.length === 0) return null;
  const [first, ...rest] = ordered;
  return (
    <aside className="bulletin-board" aria-labelledby="bulletin-heading">
      <p className="page-eyebrow">pinned to the wall</p>
      <h2 className="bulletin-heading" id="bulletin-heading">
        Notes from the desk
      </h2>
      <BulletinPost post={first} />
      {rest.slice(0, 2).map((post) => (
        <Link key={post.id} className="bulletin-more" href={`/notes#note-${post.id}`}>
          <span className="bulletin-date">{formatDateCompact(post.createdAt)}</span>
          <span className="bulletin-more-text">
            {post.title || post.body.replace(/\*+/g, "").slice(0, 90)}
            {!post.title && post.body.length > 90 ? "…" : ""}
          </span>
        </Link>
      ))}
      <Link className="bulletin-all" href="/notes">
        All notes →
      </Link>
    </aside>
  );
}
