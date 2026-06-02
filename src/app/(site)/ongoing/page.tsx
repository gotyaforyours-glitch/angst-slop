import type { Metadata } from "next";
import { StoryRow } from "@/components/story-card";
import { EmptyState } from "@/components/empty-state";
import { getStatusContent } from "@/lib/content";
import { publicMetadata } from "@/lib/metadata";

export const dynamic = "force-dynamic";

export const metadata: Metadata = publicMetadata({
  title: "Ongoing stories",
  path: "/ongoing",
  description:
    "Original angst serials still in progress. New chapters arrive as they are written.",
});

export default async function OngoingPage() {
  const stories = await getStatusContent("ongoing");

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
