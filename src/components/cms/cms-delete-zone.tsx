"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { cmsRefs } from "@/lib/cms-api";

type Target =
  | { kind: "chapter"; id: string; title: string; backHref: string }
  | { kind: "story"; id: string; title: string; chapterIds: string[]; backHref: string }
  | { kind: "series"; id: string; title: string; storyCount: number; backHref: string };

export function CmsDeleteZone({ target }: { target: Target }) {
  const router = useRouter();
  const deleteChapter = useMutation(cmsRefs.deleteChapter);
  const deleteStory = useMutation(cmsRefs.deleteStory);
  const deleteSeries = useMutation(cmsRefs.deleteSeries);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const what =
    target.kind === "chapter"
      ? "this chapter and its comments"
      : target.kind === "story"
        ? `this story, all ${target.chapterIds.length} of its chapters, and their comments`
        : `this series. Its ${target.storyCount} ${target.storyCount === 1 ? "story stays" : "stories stay"} and simply ${target.storyCount === 1 ? "becomes" : "become"} standalone`;

  async function run() {
    const typed = window.prompt(
      `Delete ${what}?\n\nThis can't be undone. Type DELETE to confirm.`,
    );
    if (typed?.trim().toUpperCase() !== "DELETE") return;
    setBusy(true);
    setError(null);
    try {
      if (target.kind === "chapter") {
        await deleteChapter({ chapterId: target.id });
      } else if (target.kind === "story") {
        for (let i = 0; i < target.chapterIds.length; i += 1) {
          setProgress(`Deleting chapter ${i + 1} of ${target.chapterIds.length}…`);
          await deleteChapter({ chapterId: target.chapterIds[i] });
        }
        setProgress("Deleting story…");
        await deleteStory({ storyId: target.id });
      } else {
        await deleteSeries({ seriesId: target.id });
      }
      router.push(target.backHref);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Couldn't delete. Try again.");
      setBusy(false);
      setProgress(null);
    }
  }

  return (
    <section className="cms-delete-zone" aria-label={`Delete ${target.kind}`}>
      <h3 className="cms-delete-title">Delete {target.kind}</h3>
      <p className="cms-hint">
        Permanently removes {what}. There&apos;s no undo.
      </p>
      <button type="button" className="cms-btn is-danger" onClick={run} disabled={busy}>
        {busy ? progress ?? "Deleting…" : `Delete ${target.kind}`}
      </button>
      {error ? (
        <p className="cms-error" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
