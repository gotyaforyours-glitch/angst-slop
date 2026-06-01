import type { Metadata } from "next";
import { StoryRow } from "@/components/story-card";
import { EmptyState } from "@/components/empty-state";
import { getStoriesByStatus } from "@/lib/sample-content";

export const metadata: Metadata = {
  title: "Completed stories",
  description:
    "Finished original angst stories you can read from the first chapter to the last.",
};

export default function CompletedPage() {
  const stories = getStoriesByStatus("completed");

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
