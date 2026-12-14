import type { Metadata } from "next";
import { BulletinPost, orderBulletin } from "@/components/author-note";
import { EmptyState } from "@/components/empty-state";
import { getPublicArchive } from "@/lib/content";
import { publicMetadata } from "@/lib/metadata";

export const dynamic = "force-dynamic";

export const metadata: Metadata = publicMetadata({
  title: "Notes from the desk",
  path: "/notes",
  description: "Small notes, announcements and diary scraps from the author.",
});

export default async function NotesPage() {
  const archive = await getPublicArchive();
  const posts = orderBulletin(archive.bulletin ?? []);

  return (
    <main className="page-frame">
      <header className="page-header">
        <p className="page-eyebrow">pinned to the wall</p>
        <h1 className="page-title">Notes from the desk</h1>
        <p className="page-copy">Announcements, the thought of the day, and scraps from the diary.</p>
      </header>
      {posts.length > 0 ? (
        <div className="notes-list">
          {posts.map((post) => (
            <BulletinPost key={post.id} post={post} full />
          ))}
        </div>
      ) : (
        <EmptyState title="No notes yet" action={{ href: "/", label: "Back to the archive" }}>
          Nothing pinned to the wall yet.
        </EmptyState>
      )}
    </main>
  );
}
