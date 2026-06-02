import type { Metadata } from "next";
import { StoryRow } from "@/components/story-card";
import { EmptyState } from "@/components/empty-state";
import { getStatusContent } from "@/lib/content";
import { publicMetadata } from "@/lib/metadata";

export const dynamic = "force-dynamic";

export const metadata: Metadata = publicMetadata({
  title: "Completed stories",
  path: "/completed",
  description:
    "Finished original angst stories you can read from the first chapter to the last.",
});

export default async function CompletedPage() {
  const stories = await getStatusContent("completed");

  return (
    <main className="page-frame">
      <header className="page-header">
        <h1 className="page-title">Completed</h1>
        <p className="page-copy">
          Finished stories you can read start to finish, with no waiting for the
          next chapter.
        </p>
      </header>

      {stories.length > 0 ? (
        <div className="story-list">
          {stories.map((story) => (
            <StoryRow key={story.slug} story={story} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No completed stories yet"
          action={{ href: "/ongoing", label: "Read ongoing stories" }}
        >
          Nothing has reached its final chapter yet. Ongoing serials are still
          unfolding.
        </EmptyState>
      )}
    </main>
  );
}
