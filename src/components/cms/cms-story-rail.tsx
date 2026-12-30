"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useConvexAuth, useQuery } from "convex/react";
import { cmsRefs } from "@/lib/cms-api";
import type { CmsDashboard } from "@/lib/cms-types";
import { adminStoryHref, oneShotChapter } from "@/lib/one-shot";
import { chapterLiveState, LiveBadge, storyLiveState } from "./cms-live";
import { useCmsPreview } from "./cms-preview";

const RESERVED = new Set(["new"]);

function parseStoryPath(pathname: string) {
  const match = pathname.match(/^\/admin\/stories\/([^/]+)(?:\/chapters\/([^/]+))?/);
  if (!match || RESERVED.has(match[1])) return null;
  return { storySlug: match[1], chapterSlug: match[2] };
}

/**
 * "You are here" panel in the left rail. Whenever the author is inside a
 * story (its chapters, details, or a chapter editor) the rail shows that
 * story, whether it's live, and every chapter in reading order.
 */
export function CmsStoryRail({
  pathname: pathnameOverride,
}: {
  /** For design previews only; normally read from the router. */
  pathname?: string;
} = {}) {
  const routerPathname = usePathname();
  const pathname = pathnameOverride ?? routerPathname;
  const preview = useCmsPreview();
  const { isAuthenticated } = useConvexAuth();
  const target = parseStoryPath(pathname);
  const live = useQuery(
    cmsRefs.getDashboard,
    !preview && isAuthenticated && target ? {} : "skip",
  );
  const dashboard: CmsDashboard | undefined = preview?.dashboard ?? live;

  if (!target || !dashboard) return null;
  const story = dashboard.stories.find((item) => item.slug === target.storySlug);
  if (!story) return null;

  const storyState = storyLiveState(story);
  const base = `/admin/stories/${story.slug}`;
  const only = oneShotChapter(story);

  return (
    <section className="cms-story-rail" aria-label="Current story">
      <Link href="/admin/stories" className="cms-story-rail-back">
        ← All stories
      </Link>
      <p className="cms-nav-group">Writing in</p>
      <Link href={adminStoryHref(story)} className="cms-story-rail-head">
        {story.seriesTitle ? (
          <span className="cms-story-rail-series">{story.seriesTitle}</span>
        ) : null}
        <span className="cms-story-rail-title">{story.title}</span>
        <LiveBadge state={storyState} />
      </Link>
      {only ? null : (
      <>
      <ol className="cms-story-rail-list">
        {story.chapters.map((chapter) => {
          const state = chapterLiveState(chapter, story);
          const active = target.chapterSlug === chapter.slug;
          return (
            <li key={chapter.id}>
              <Link
                href={`${base}/chapters/${chapter.slug}`}
                className={`cms-story-rail-link${active ? " is-active" : ""}`}
                aria-current={active ? "page" : undefined}
                title={`${chapter.title}: ${state.label}`}
              >
                <span className={`cms-live-dot is-${state.tone}`} aria-hidden="true" />
                <span className="cms-story-rail-label">{chapter.title}</span>
              </Link>
            </li>
          );
        })}
      </ol>
      <Link href={`${base}/chapters/new`} className="cms-story-rail-new">
        + New chapter
      </Link>
      </>
      )}
    </section>
  );
}
