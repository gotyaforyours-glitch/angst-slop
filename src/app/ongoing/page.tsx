import type { Metadata } from "next";
import { StoryRow } from "@/components/story-card";
import { EmptyState } from "@/components/empty-state";
import { getStoriesByStatus } from "@/lib/sample-content";

export const metadata: Metadata = {
  title: "Ongoing stories",
  description:
    "Original angst serials still in progress. New chapters arrive as they are written.",
};

export default function OngoingPage() {
  const stories = getStoriesByStatus("ongoing");

  return (
    <main className="page-frame">
      <header className="page-header">
        <h1 className="page-title">Ongoing</h1>
        <p className="page-copy">
          Serials still in progress. New chapters arrive as they are written, so
          these are the stories to follow rather than finish.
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
          title="No ongoing stories yet"
          action={{ href: "/completed", label: "Read completed stories" }}
        >
          Nothing is mid-serial right now. Completed stories are ready to read
          start to finish.
        </EmptyState>
      )}
    </main>
  );
}
