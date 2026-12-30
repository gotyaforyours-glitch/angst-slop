"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { CmsDeleteZone } from "./cms-delete-zone";
import { BulletinView } from "./cms-bulletin";
import { StatsView } from "./cms-stats";
import { adminStoryHref, oneShotChapter } from "@/lib/one-shot";
import { useEffect, useId, useState, type ComponentProps } from "react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import {
  cmsRefs,
  type CommentUpdateArgs,
  type SocialAccountSaveArgs,
  type StorySaveArgs,
} from "@/lib/cms-api";
import { canUseStandardPublishingActions } from "@/lib/cms-rules";
import type {
  CmsChapter,
  CmsComment,
  CmsCommentStatus,
  CmsDashboard,
  CmsSeries,
  CmsSocialAccount,
  CmsStory,
  CmsTag,
} from "@/lib/cms-types";
import {
  formatDate,
  formatExactTimestamp,
  formatWordCount,
} from "@/lib/format";
import { CmsEmpty } from "./cms-empty";
import { CmsStatus } from "./cms-status";
import { CmsTopbar, type Crumb } from "./cms-topbar";
import {
  chapterLiveState,
  LiveBadge,
  storyIsPublic,
  storyLiveState,
  sumWords,
} from "./cms-live";
import { useCmsPreview } from "./cms-preview";
import { SeriesForm, type SeriesFormValues } from "./series-form";
import { StoriesRows } from "./stories-rows";
import {
  StoryMetadataForm,
  type StoryFormValues,
  type StoryStatusValue,
} from "./story-metadata-form";
import { TagForm, type TagFormValues } from "./tag-form";
import {
  SocialAccountForm,
  type SocialAccountFormValues,
} from "./social-account-form";
import { SortableChapters } from "./sortable-chapters";
import { ChapterEditor, type ChapterEditorData } from "./chapter-editor";

type ChapterSavePayload = Parameters<
  NonNullable<ComponentProps<typeof ChapterEditor>["onSave"]>
>[0];

export type StoriesFilter = "all" | "drafts" | "scheduled";

type CmsWorkspaceProps =
  | { view: "dashboard" | "series" | "tags" | "social" | "bulletin" | "stats" | "comments" | "chapters" | "drafts" | "scheduled" }
  | { view: "stories"; show?: StoriesFilter }
  | { view: "seriesForm"; seriesSlug?: string }
  | { view: "storyForm"; storySlug?: string }
  | { view: "storyHome"; storySlug: string }
  | { view: "storyChapters"; storySlug: string }
  | { view: "storyComments"; storySlug: string }
  | { view: "chapterForm"; storySlug: string; chapterSlug?: string }
  | { view: "tagForm"; tagSlug?: string };

export function CmsWorkspace(props: CmsWorkspaceProps) {
  const preview = useCmsPreview();
  const { isAuthenticated } = useConvexAuth();
  const liveDashboard = useQuery(
    cmsRefs.getDashboard,
    !preview && isAuthenticated ? {} : "skip",
  );
  const dashboard = preview?.dashboard ?? liveDashboard;
  const chapterBlocksArgs =
    props.view === "chapterForm" && props.chapterSlug
      ? { storySlug: props.storySlug, chapterSlug: props.chapterSlug }
      : null;
  const liveChapterBlocks = useQuery(
    cmsRefs.getChapterBlocks,
    !preview && isAuthenticated && chapterBlocksArgs ? chapterBlocksArgs : "skip",
  );
  const chapterBlocks = preview ? preview.chapterBlocks : liveChapterBlocks;
  const router = useRouter();
  const upsertSeries = useMutation(cmsRefs.upsertSeries);
  const upsertTag = useMutation(cmsRefs.upsertTag);
  const generateCoverUploadUrl = useMutation(cmsRefs.generateCoverUploadUrl);
  const registerCoverAsset = useMutation(cmsRefs.registerCoverAsset);
  const upsertStory = useMutation(cmsRefs.upsertStory);
  const upsertChapterDraft = useMutation(cmsRefs.upsertChapterDraft);
  const reorderChapters = useMutation(cmsRefs.reorderChapters);
  const publishChapterNow = useMutation(cmsRefs.publishChapterNow);
  const scheduleChapter = useMutation(cmsRefs.scheduleChapter);
  const upsertSocialAccount = useMutation(cmsRefs.upsertSocialAccount);
  const deleteSocialAccount = useMutation(cmsRefs.deleteSocialAccount);
  const upsertBulletinPost = useMutation(cmsRefs.upsertBulletinPost);
  useEffect(() => {
    try {
      localStorage.setItem("sc-no-track", "1");
    } catch {}
  }, []);
  const deleteBulletinPost = useMutation(cmsRefs.deleteBulletinPost);
  const markCommentReviewed = useMutation(cmsRefs.markCommentReviewed);
  const updateComment = useMutation(cmsRefs.updateComment);
  const setCommentStatus = useMutation(cmsRefs.setCommentStatus);

  if (!dashboard) {
    return <LoadingCms />;
  }

  async function saveSeries(values: SeriesFormValues, id?: string) {
    const result = await upsertSeries({
      id,
      title: values.title,
      slug: values.slug,
      summary: values.summary,
      authorNote: values.authorNote,
      status: values.status,
    });
    router.push(`/admin/series/${result.slug}`);
  }

  async function saveTag(values: TagFormValues, id?: string) {
    const result = await upsertTag({ id, ...values });
    router.push(`/admin/tags/${result.slug}`);
  }

  async function saveSocial(values: SocialAccountFormValues, id?: string) {
    const args: SocialAccountSaveArgs = {
      id,
      platform: values.platform,
      label: values.label,
      url: values.url,
      handle: values.handle,
      visible: values.visible,
      sortOrder: values.sortOrder,
    };
    await upsertSocialAccount(args);
  }

  async function uploadCover(file: File | undefined) {
    if (!file) {
      return undefined;
    }
    const uploadUrl = await generateCoverUploadUrl({});
    const response = await fetch(uploadUrl, {
      method: "POST",
      headers: { "Content-Type": file.type },
      body: file,
    });
    if (!response.ok) {
      throw new Error("Cover upload failed.");
    }
    const { storageId } = (await response.json()) as { storageId: string };
    const asset = await registerCoverAsset({
      storageId,
      fileName: file.name,
      contentType: file.type,
      altText: file.name,
    });
    return asset.id;
  }

  async function saveStory(
    values: StoryFormValues,
    file?: File,
    id?: string,
    visionFile?: File,
  ) {
    const coverAssetId = await uploadCover(file);
    const visionAssetId = await uploadCover(visionFile);
    const args: StorySaveArgs = {
      id,
      title: values.title,
      slug: values.slug,
      subtitle: values.subtitle,
      synopsis: values.synopsis,
      authorNote: values.authorNote,
      status: values.status,
      seriesSlug: values.seriesSlug || undefined,
      featured: values.featured,
      oneShot: values.oneShot,
      tagSlugs: values.tagSlugs,
      warningSlugs: values.warningSlugs,
      coverAssetId,
      removeCover: values.removeCover,
      visionAssetId,
      removeVision: values.removeVision,
    };
    const result = await upsertStory(args);
    router.push(
      id ? `/admin/stories/${result.slug}/details` : `/admin/stories/${result.slug}`,
    );
  }

  async function saveChapter(
    payload: ChapterSavePayload,
    storySlug: string,
    chapterId?: string,
  ) {
    const photoAssetIds: string[] = [];
    for (const photo of payload.photos) {
      const id = photo.id ?? (await uploadCover(photo.file));
      if (id) photoAssetIds.push(id);
    }
    const result = await upsertChapterDraft({
      id: chapterId,
      storySlug,
      photoAssetIds,
      title: payload.title,
      slug: payload.slug,
      summary: payload.summary,
      songUrl: payload.songUrl,
      songLabel: payload.songLabel,
      blocks: payload.blocks,
      wordCount: payload.wordCount,
    });
    router.push(`/admin/stories/${storySlug}/chapters/${result.slug}`);
  }

  if (props.view === "dashboard") {
    return <DashboardView dashboard={dashboard} />;
  }
  if (props.view === "stories") {
    return <StoriesView dashboard={dashboard} show={props.show ?? "all"} />;
  }
  if (props.view === "series" || props.view === "chapters") {
    return <StoriesView dashboard={dashboard} show="all" />;
  }
  if (props.view === "drafts" || props.view === "scheduled") {
    return <StoriesView dashboard={dashboard} show={props.view} />;
  }
  if (props.view === "tags") {
    return <TagsView tags={dashboard.tags} />;
  }
  if (props.view === "stats") {
    return <StatsView dashboard={dashboard} />;
  }
  if (props.view === "bulletin") {
    return (
      <BulletinView
        posts={dashboard.bulletin ?? []}
        onSave={async (values, id) => {
          await upsertBulletinPost({
            id,
            title: values.title || undefined,
            body: values.body,
            pinned: values.pinned,
            visible: values.visible,
          });
        }}
        onDelete={async (id) => {
          await deleteBulletinPost({ id });
        }}
      />
    );
  }
  if (props.view === "social") {
    return (
      <SocialView
        accounts={dashboard.socialAccounts}
        onSave={saveSocial}
        onToggle={(account) =>
          saveSocial(
            {
              platform: account.platform,
              label: account.label,
              url: account.url,
              handle: account.handle,
              visible: !account.visible,
              sortOrder: account.sortOrder,
            },
            account.id,
          )
        }
        onDelete={async (id) => {
          await deleteSocialAccount({ id });
        }}
      />
    );
  }
  if (props.view === "comments") {
    return (
      <CommentsView
        comments={dashboard.comments}
        onReviewed={async (id) => {
          await markCommentReviewed({ id });
        }}
        onUpdate={async (args) => {
          await updateComment(args);
        }}
        onStatus={async (id, status) => {
          await setCommentStatus({ id, status });
        }}
      />
    );
  }
  if (props.view === "storyComments") {
    const story = dashboard.stories.find((item) => item.slug === props.storySlug);
    if (!story) return <MissingCms />;
    const storyComments = dashboard.comments.filter(
      (comment) => comment.storySlug === story.slug,
    );
    return (
      <div className="cms-content">
        <StoryHeader story={story} dashboard={dashboard} tab="comments" />
        <CommentsView
          embedded
          comments={storyComments}
          onReviewed={async (id) => {
            await markCommentReviewed({ id });
          }}
          onUpdate={async (args) => {
            await updateComment(args);
          }}
          onStatus={async (id, status) => {
            await setCommentStatus({ id, status });
          }}
        />
      </div>
    );
  }
  if (props.view === "seriesForm") {
    const series = props.seriesSlug
      ? dashboard.series.find((item) => item.slug === props.seriesSlug)
      : undefined;
    if (props.seriesSlug && !series) return <MissingCms />;
    return (
      <SeriesFormView
        series={series}
        storyCount={
          series ? dashboard.stories.filter((item) => item.seriesSlug === series.slug).length : 0
        }
        onSubmit={(values) => saveSeries(values, series?.id)}
      />
    );
  }
  if (props.view === "tagForm") {
    const tag = props.tagSlug
      ? dashboard.tags.find((item) => item.slug === props.tagSlug)
      : undefined;
    if (props.tagSlug && !tag) return <MissingCms />;
    return <TagFormView tag={tag} onSubmit={(values) => saveTag(values, tag?.id)} />;
  }
  if (props.view === "storyForm") {
    const story = props.storySlug
      ? dashboard.stories.find((item) => item.slug === props.storySlug)
      : undefined;
    if (props.storySlug && !story) return <MissingCms />;
    return (
      <StoryFormView
        story={story}
        dashboard={dashboard}
        onSubmit={(values, file, visionFile) => saveStory(values, file, story?.id, visionFile)}
      />
    );
  }
  if (props.view === "storyChapters" || props.view === "storyHome") {
    const story = dashboard.stories.find((item) => item.slug === props.storySlug);
    if (!story) return <MissingCms />;
    return (
      <StoryChaptersView
        story={story}
        dashboard={dashboard}
        onReorder={async (chapterIds) => {
          await reorderChapters({ storySlug: story.slug, chapterIds });
        }}
      />
    );
  }
  if (props.view === "chapterForm") {
    const story = dashboard.stories.find((item) => item.slug === props.storySlug);
    if (!story) return <MissingCms />;
    const chapter = props.chapterSlug
      ? story.chapters.find((item) => item.slug === props.chapterSlug)
      : undefined;
    if (props.chapterSlug && !chapter) return <MissingCms />;
    if (props.chapterSlug && chapterBlocks === undefined) return <LoadingCms />;
    if (props.chapterSlug && chapterBlocks === null) return <MissingCms />;
    return (
      <ChapterFormView
        story={story}
        dashboard={dashboard}
        chapter={chapter}
        chapterBlocks={chapterBlocks?.blocks}
        onSave={(payload) => saveChapter(payload, story.slug, chapter?.id)}
        onPublish={
          chapter
            ? async () => {
                await publishChapterNow({ chapterId: chapter.id });
              }
            : undefined
        }
        onSchedule={
          chapter
            ? async (whenIso) => {
                await scheduleChapter({
                  chapterId: chapter.id,
                  scheduledFor: new Date(whenIso).getTime(),
                });
              }
            : undefined
        }
      />
    );
  }

  return null;
}

function LoadingCms() {
  return (
    <div className="cms-content">
      <p className="cms-kicker">Loading</p>
    </div>
  );
}

function MissingCms() {
  return (
    <div className="cms-content">
      <CmsTopbar title="Not found" />
      <CmsEmpty title="Not found">That CMS record is not available.</CmsEmpty>
    </div>
  );
}

function DashboardView({ dashboard }: { dashboard: CmsDashboard }) {
  const latest = dashboard.stories.slice(0, 6);
  return (
    <div className="cms-content">
      <CmsTopbar
        title="Home"
        actions={
          <>
            <Link className="cms-btn" href="/admin/series/new">
              New series
            </Link>
            <Link className="cms-btn is-primary" href="/admin/stories/new">
              New story
            </Link>
          </>
        }
      />
      <div className="cms-summary-strip" aria-label="Workspace summary">
        <Stat label="Stories" value={dashboard.totals.stories} />
        <Stat label="Unpublished chapters" value={dashboard.totals.drafts} />
        <Stat label="Scheduled" value={dashboard.totals.scheduled} />
        <Stat label="Published chapters" value={dashboard.totals.publishedChapters} />
      </div>
      <section className="cms-section" aria-labelledby="dashboard-recent-stories">
        <div className="cms-section-head">
          <h2 id="dashboard-recent-stories" className="cms-section-title">
            Recent stories
          </h2>
          {latest.length > 0 ? (
            <span className="cms-section-aside">Latest {latest.length}</span>
          ) : null}
        </div>
        {latest.length > 0 ? (
          <StoriesRows stories={latest} />
        ) : (
          <CmsEmpty
            title="No stories yet"
            actions={[{ href: "/admin/stories/new", label: "Create story", primary: true }]}
          >
            Start with a story record, then add chapters from its chapter manager.
          </CmsEmpty>
        )}
      </section>
    </div>
  );
}

function StoriesView({
  dashboard,
  show,
}: {
  dashboard: CmsDashboard;
  show: StoriesFilter;
}) {
  const filters: { key: StoriesFilter; label: string; count?: number; href: string }[] = [
    { key: "all", label: "All stories", href: "/admin/stories" },
    {
      key: "drafts",
      label: "Unpublished chapters",
      count: dashboard.drafts.length,
      href: "/admin/stories?show=drafts",
    },
    {
      key: "scheduled",
      label: "Scheduled",
      count: dashboard.scheduled.length,
      href: "/admin/stories?show=scheduled",
    },
  ];

  return (
    <div className="cms-content">
      <CmsTopbar
        title="Stories"
        actions={
          <>
            <Link className="cms-btn" href="/admin/series/new">
              New series
            </Link>
            <Link className="cms-btn is-primary" href="/admin/stories/new">
              New story
            </Link>
          </>
        }
      />
      <nav className="cms-filter-row" aria-label="Story filters">
        {filters.map((filter) => (
          <Link
            key={filter.key}
            href={filter.href}
            className={`cms-filter-btn${show === filter.key ? " is-active" : ""}`}
            aria-current={show === filter.key ? "page" : undefined}
          >
            {filter.label}
            {filter.count ? <span>{filter.count}</span> : null}
          </Link>
        ))}
      </nav>
      {show === "all" ? (
        <StoryShelves dashboard={dashboard} />
      ) : (
        <ChapterQueue
          dashboard={dashboard}
          chapters={show === "drafts" ? dashboard.drafts : dashboard.scheduled}
          emptyTitle={show === "drafts" ? "Nothing unpublished" : "Nothing scheduled"}
        />
      )}
    </div>
  );
}

function bySeriesOrder(a: CmsStory, b: CmsStory) {
  return a.title.localeCompare(b.title, undefined, { numeric: true });
}

/** Stories grouped onto their series shelves, then standalone stories. */
function StoryShelves({ dashboard }: { dashboard: CmsDashboard }) {
  const standalone = dashboard.stories.filter((story) => !story.seriesSlug);

  if (dashboard.stories.length === 0) {
    return (
      <CmsEmpty
        title="No stories yet"
        actions={[{ href: "/admin/stories/new", label: "Create story", primary: true }]}
      >
        A story holds chapters. A series is an optional shelf that groups several stories.
      </CmsEmpty>
    );
  }

  return (
    <div className="cms-shelves">
      {dashboard.series.map((series) => {
        const stories = dashboard.stories
          .filter((story) => story.seriesSlug === series.slug)
          .sort(bySeriesOrder);
        return (
          <section key={series.id} className="cms-shelf" aria-label={`Series: ${series.title}`}>
            <header className="cms-shelf-head">
              <div>
                <p className="cms-shelf-kicker">
                  Series · {stories.length} stor{stories.length === 1 ? "y" : "ies"}
                </p>
                <h2 className="cms-shelf-title">{series.title}</h2>
                {series.summary ? <p className="cms-shelf-copy">{series.summary}</p> : null}
              </div>
              <div className="cms-shelf-actions">
                <LiveBadge
                  state={
                    series.status === "published"
                      ? { tone: "live", label: "Series page live", detail: "Readers can open the series page." }
                      : series.status === "hidden" || series.status === "archived"
                        ? { tone: "hidden", label: "Series hidden", detail: "The series page is hidden." }
                        : { tone: "private", label: "Series page not live", detail: "The series page is still a draft." }
                  }
                />
                <Link className="cms-btn is-sm" href={`/admin/series/${series.slug}`}>
                  Edit series
                </Link>
              </div>
            </header>
            {stories.length > 0 ? (
              <StoriesRows stories={stories} />
            ) : (
              <p className="cms-shelf-empty">
                No stories on this shelf yet. Open a story, go to Details, and pick this series.
              </p>
            )}
          </section>
        );
      })}
      {standalone.length > 0 ? (
        <section className="cms-shelf" aria-label="Standalone stories">
          <header className="cms-shelf-head">
            <div>
              <p className="cms-shelf-kicker">Not in a series</p>
              <h2 className="cms-shelf-title">Standalone stories</h2>
            </div>
          </header>
          <StoriesRows stories={standalone} />
        </section>
      ) : null}
    </div>
  );
}

/** Chapters from many stories, but always grouped under the story they belong to. */
function ChapterQueue({
  dashboard,
  chapters,
  emptyTitle,
}: {
  dashboard: CmsDashboard;
  chapters: CmsChapter[];
  emptyTitle: string;
}) {
  if (chapters.length === 0) {
    return <CmsEmpty title={emptyTitle}>Every chapter here is already live.</CmsEmpty>;
  }
  const groups = new Map<string, CmsChapter[]>();
  for (const chapter of chapters) {
    const list = groups.get(chapter.storySlug) ?? [];
    list.push(chapter);
    groups.set(chapter.storySlug, list);
  }
  return (
    <div className="cms-shelves">
      {[...groups.entries()].map(([storySlug, list]) => {
        const story = dashboard.stories.find((item) => item.slug === storySlug);
        const ordered = [...list].sort((a, b) => a.sortOrder - b.sortOrder);
        return (
          <section key={storySlug} className="cms-shelf">
            <header className="cms-shelf-head">
              <div>
                {story?.seriesTitle ? (
                  <p className="cms-shelf-kicker">{story.seriesTitle}</p>
                ) : (
                  <p className="cms-shelf-kicker">Story</p>
                )}
                <h2 className="cms-shelf-title">
                  <Link href={`/admin/stories/${storySlug}`}>{story?.title ?? list[0].storyTitle}</Link>
                </h2>
              </div>
              {story ? (
                <div className="cms-shelf-actions">
                  <LiveBadge state={storyLiveState(story)} />
                </div>
              ) : null}
            </header>
            <ul className="cms-story-list">
              {ordered.map((chapter) => {
                const state = story
                  ? chapterLiveState(chapter, story)
                  : chapterLiveStateFallback(chapter);
                return (
                  <li key={chapter.id} className="cms-story-item">
                    <Link
                      className="cms-story-link"
                      href={`/admin/stories/${storySlug}/chapters/${chapter.slug}`}
                    >
                      <span className="cms-story-main">
                        <span className="cms-story-title is-chapter">{chapter.title}</span>
                        <span className="cms-story-sub">
                          {formatWordCount(chapter.wordCount ?? 0)}
                          <span className="meta-sep" aria-hidden="true">
                            ·
                          </span>
                          {state.detail}
                        </span>
                      </span>
                      <span className="cms-story-side">
                        <LiveBadge state={state} />
                        <span className="cms-story-date">Edited {formatDate(chapter.updatedAt)}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function chapterLiveStateFallback(chapter: CmsChapter) {
  return chapter.status === "scheduled"
    ? { tone: "scheduled" as const, label: "Scheduled", detail: "Waiting for its scheduled time." }
    : { tone: "private" as const, label: "Not live", detail: "Draft. Only you can see it." };
}

function TagsView({ tags }: { tags: CmsTag[] }) {
  return (
    <div className="cms-content">
      <CmsTopbar
        title="Tags"
        actions={
          <Link className="cms-btn is-primary" href="/admin/tags/new">
            New tag
          </Link>
        }
      />
      {tags.length > 0 ? (
        <div className="cms-rows cms-rows--tags">
          <div className="cms-rows__head">
            <span>Tag</span>
            <span>Kind</span>
            <span>Stories</span>
            <span>Updated</span>
            <span className="cms-rowhead-end">Manage</span>
          </div>
          {tags.map((tag) => (
            <div className="cms-rows__row" key={tag.id}>
              <div className="cms-c-title">
                <Link className="cms-c-titlelink" href={`/admin/tags/${tag.slug}`}>
                  {tag.name}
                </Link>
                <div className="cms-c-sub">{tag.description || tag.authorNote || "No note"}</div>
              </div>
              <CmsStatus status={tag.kind} cellLabel="Kind" />
              <span className="cms-c-muted" data-cell="Stories">
                {tag.storyCount}
              </span>
              <span className="cms-c-muted" data-cell="Updated">
                {formatDate(tag.updatedAt)}
              </span>
              <div className="cms-c-actions">
                <Link className="cms-btn is-sm" href={`/admin/tags/${tag.slug}`}>
                  Edit
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <CmsEmpty
          title="No tags"
          actions={[{ href: "/admin/tags/new", label: "Create tag", primary: true }]}
        >
          Add genre, trope, and warning labels before assigning them to stories.
        </CmsEmpty>
      )}
    </div>
  );
}

function SocialView({
  accounts,
  onSave,
  onToggle,
  onDelete,
}: {
  accounts: CmsSocialAccount[];
  onSave: (values: SocialAccountFormValues, id?: string) => Promise<void>;
  onToggle: (account: CmsSocialAccount) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  return (
    <div className="cms-content">
      <CmsTopbar title="Social" />
      <div className="cms-split">
        <section className="cms-section" aria-labelledby="social-list-title">
          <div className="cms-section-head">
            <h2 id="social-list-title" className="cms-section-title">
              Accounts
            </h2>
            <span className="cms-section-aside">
              {accounts.filter((account) => account.visible).length} public
            </span>
          </div>
          {accounts.length > 0 ? (
            <div className="cms-rows cms-rows--social">
              <div className="cms-rows__head">
                <span>Account</span>
                <span>Visibility</span>
                <span>Updated</span>
                <span className="cms-rowhead-end">Manage</span>
              </div>
              {accounts.map((account) => (
                <SocialAccountRow
                  key={`${account.id}-${account.updatedAt}-${account.visible}`}
                  account={account}
                  onSave={(values) => onSave(values, account.id)}
                  onToggle={() => onToggle(account)}
                  onDelete={() => onDelete(account.id)}
                />
              ))}
            </div>
          ) : (
            <CmsEmpty title="No social accounts">
              Add accounts here and visible ones will appear in the public footer.
            </CmsEmpty>
          )}
        </section>
        <section className="cms-section" aria-labelledby="social-form-title">
          <h2 id="social-form-title" className="sr-only">
            Add social account
          </h2>
          <SocialAccountForm onSubmit={(values) => onSave(values)} />
        </section>
      </div>
    </div>
  );
}

function SocialAccountRow({
  account,
  onSave,
  onToggle,
  onDelete,
}: {
  account: CmsSocialAccount;
  onSave: (values: SocialAccountFormValues) => Promise<void>;
  onToggle: () => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const baseId = useId();
  const [values, setValues] = useState<SocialAccountFormValues>({
    platform: account.platform,
    label: account.label,
    url: account.url,
    handle: account.handle,
    visible: account.visible,
    sortOrder: account.sortOrder,
  });
  const [status, setStatus] = useState<string | null>(null);

  function update<K extends keyof SocialAccountFormValues>(
    key: K,
    value: SocialAccountFormValues[K],
  ) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setStatus(null);
  }

  async function save() {
    setStatus(null);
    try {
      await onSave(values);
      setStatus("Saved.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Save failed.");
    }
  }

  return (
    <div className="cms-rows__row">
      <div className="cms-social-edit">
        <label className="sr-only" htmlFor={`${baseId}-label`}>
          Label
        </label>
        <input
          id={`${baseId}-label`}
          className="cms-input"
          value={values.label}
          onChange={(event) => update("label", event.target.value)}
        />
        <label className="sr-only" htmlFor={`${baseId}-url`}>
          URL
        </label>
        <input
          id={`${baseId}-url`}
          className="cms-input"
          value={values.url}
          onChange={(event) => update("url", event.target.value)}
        />
        <div className="cms-social-edit-meta">
          <label className="sr-only" htmlFor={`${baseId}-platform`}>
            Platform
          </label>
          <input
            id={`${baseId}-platform`}
            className="cms-input"
            value={values.platform}
            onChange={(event) => update("platform", event.target.value)}
            placeholder="Platform"
          />
          <label className="sr-only" htmlFor={`${baseId}-handle`}>
            Handle
          </label>
          <input
            id={`${baseId}-handle`}
            className="cms-input"
            value={values.handle}
            onChange={(event) => update("handle", event.target.value)}
            placeholder="@handle"
          />
        </div>
      </div>
      <CmsStatus
        status={account.visible ? "published" : "hidden"}
        cellLabel="Visibility"
      />
      <span className="cms-c-muted" data-cell="Updated">
        {status ?? formatDate(account.updatedAt)}
      </span>
      <div className="cms-c-actions">
        <button type="button" className="cms-btn is-sm" onClick={save}>
          Save
        </button>
        <button type="button" className="cms-btn is-sm" onClick={onToggle}>
          {account.visible ? "Hide" : "Show"}
        </button>
        <button type="button" className="cms-btn is-sm is-danger" onClick={onDelete}>
          Remove
        </button>
      </div>
    </div>
  );
}

type CommentFilter = "needs-review" | "visible" | "hidden" | "deleted";

const COMMENT_FILTER_LABELS: Record<CommentFilter, string> = {
  "needs-review": "Needs review",
  visible: "Visible",
  hidden: "Hidden",
  deleted: "Deleted",
};

function CommentsView({
  comments,
  embedded = false,
  onReviewed,
  onUpdate,
  onStatus,
}: {
  comments: CmsComment[];
  embedded?: boolean;
  onReviewed: (id: string) => Promise<void>;
  onUpdate: (args: CommentUpdateArgs) => Promise<void>;
  onStatus: (id: string, status: CmsCommentStatus) => Promise<void>;
}) {
  const [filter, setFilter] = useState<CommentFilter>("needs-review");
  const counts = {
    "needs-review": comments.filter(
      (comment) => comment.status === "visible" && !comment.reviewed,
    ).length,
    visible: comments.filter((comment) => comment.status === "visible").length,
    hidden: comments.filter((comment) => comment.status === "hidden").length,
    deleted: comments.filter((comment) => comment.status === "deleted").length,
  } satisfies Record<CommentFilter, number>;
  const filtered = comments.filter((comment) => {
    if (filter === "needs-review") {
      return comment.status === "visible" && !comment.reviewed;
    }
    return comment.status === filter;
  });

  return (
    <div className="cms-content">
      {embedded ? null : <CmsTopbar title="Comments" />}
      <div className="cms-filter-row" aria-label="Comment filters">
        {(Object.keys(COMMENT_FILTER_LABELS) as CommentFilter[]).map((key) => (
          <button
            key={key}
            type="button"
            className={`cms-filter-btn${filter === key ? " is-active" : ""}`}
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
          >
            {COMMENT_FILTER_LABELS[key]}
            {counts[key] > 0 ? <span>{counts[key]}</span> : null}
          </button>
        ))}
      </div>
      {filtered.length > 0 ? (
        <div className="cms-rows cms-rows--comments">
          <div className="cms-rows__head">
            <span>Comment</span>
            <span>Target</span>
            <span>Status</span>
            <span>Created</span>
            <span>Moderated</span>
            <span className="cms-rowhead-end">Manage</span>
          </div>
          {filtered.map((comment) => (
            <CommentRow
              key={`${comment.id}-${comment.status}-${comment.updatedAt}`}
              comment={comment}
              onReviewed={() => onReviewed(comment.id)}
              onUpdate={(body) => onUpdate({ id: comment.id, body })}
              onStatus={(status) => onStatus(comment.id, status)}
            />
          ))}
        </div>
      ) : (
        <CmsEmpty title={`No ${COMMENT_FILTER_LABELS[filter].toLowerCase()} comments`}>
          This queue is empty.
        </CmsEmpty>
      )}
    </div>
  );
}

function CommentRow({
  comment,
  onReviewed,
  onUpdate,
  onStatus,
}: {
  comment: CmsComment;
  onReviewed: () => Promise<void>;
  onUpdate: (body: string) => Promise<void>;
  onStatus: (status: CmsCommentStatus) => Promise<void>;
}) {
  const [body, setBody] = useState(comment.body);
  const [status, setStatus] = useState<string | null>(null);
  const moderationDate =
    comment.deletedAt ?? comment.hiddenAt ?? comment.editedAt ?? comment.updatedAt;
  const targetHref = commentTargetHref(comment);
  const targetLabel = commentTargetLabel(comment);
  const targetContext = commentTargetContext(comment);

  async function run(action: () => Promise<void>, success: string) {
    setStatus(null);
    try {
      await action();
      setStatus(success);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Action failed.");
    }
  }

  return (
    <div className="cms-rows__row">
      <div className="cms-comment-edit" data-cell="Comment">
        <label className="sr-only" htmlFor={`comment-${comment.id}`}>
          Comment text
        </label>
        <textarea
          id={`comment-${comment.id}`}
          className="cms-textarea"
          rows={3}
          value={body}
          onChange={(event) => {
            setBody(event.target.value);
            setStatus(null);
          }}
          disabled={comment.status === "deleted"}
        />
        <div className="cms-c-sub">
          <span>{comment.reviewed ? "Reviewed" : "Unreviewed"}</span>
          {comment.editedAt ? (
            <>
              <span className="meta-sep" aria-hidden="true">
                /
              </span>
              <span>Edited</span>
            </>
          ) : null}
        </div>
      </div>
      <div className="cms-c-title" data-cell="Target">
        <Link className="cms-c-titlelink" href={targetHref}>
          {targetLabel}
        </Link>
        <div className="cms-c-sub">{targetContext}</div>
      </div>
      <CmsStatus status={comment.status} cellLabel="Status" />
      <span className="cms-c-muted" data-cell="Created">
        {formatExactTimestamp(comment.createdAt)}
      </span>
      <span className="cms-c-muted" data-cell="Moderated">
        {formatExactTimestamp(moderationDate)}
      </span>
      <div className="cms-c-actions">
        {comment.status === "visible" && !comment.reviewed ? (
          <button
            type="button"
            className="cms-btn is-sm"
            onClick={() => run(onReviewed, "Reviewed.")}
          >
            Reviewed
          </button>
        ) : null}
        <button
          type="button"
          className="cms-btn is-sm"
          disabled={comment.status === "deleted" || body.trim() === comment.body}
          onClick={() => run(() => onUpdate(body), "Saved.")}
        >
          Edit
        </button>
        {comment.status === "visible" ? (
          <button
            type="button"
            className="cms-btn is-sm"
            onClick={() => run(() => onStatus("hidden"), "Hidden.")}
          >
            Hide
          </button>
        ) : null}
        {comment.status === "hidden" ? (
          <button
            type="button"
            className="cms-btn is-sm"
            onClick={() => run(() => onStatus("visible"), "Visible.")}
          >
            Show
          </button>
        ) : null}
        {comment.status !== "deleted" ? (
          <button
            type="button"
            className="cms-btn is-sm is-danger"
            onClick={() => run(() => onStatus("deleted"), "Deleted.")}
          >
            Delete
          </button>
        ) : null}
        <span className="cms-form-status" role="status">
          {status ?? ""}
        </span>
      </div>
    </div>
  );
}

function commentTargetHref(comment: CmsComment) {
  if (comment.targetType === "chapter" && comment.storySlug && comment.chapterSlug) {
    return `/admin/stories/${comment.storySlug}/chapters/${comment.chapterSlug}`;
  }
  if (comment.targetType === "series" && comment.seriesSlug) {
    return `/admin/series/${comment.seriesSlug}`;
  }
  if (comment.storySlug) {
    return `/admin/stories/${comment.storySlug}`;
  }
  return "/admin/comments";
}

function commentTargetLabel(comment: CmsComment) {
  if (comment.targetType === "chapter") {
    return comment.chapterTitle ?? "Missing chapter";
  }
  if (comment.targetType === "series") {
    return comment.seriesTitle ?? "Missing series";
  }
  return comment.storyTitle ?? "Missing story";
}

function commentTargetContext(comment: CmsComment) {
  if (comment.targetType === "chapter") {
    return comment.storyTitle ?? "Chapter thread";
  }
  if (comment.targetType === "series") {
    return "Series thread";
  }
  return "Story thread";
}

function SeriesFormView({
  series,
  storyCount,
  onSubmit,
}: {
  series?: CmsSeries;
  storyCount?: number;
  onSubmit: (values: SeriesFormValues) => Promise<void>;
}) {
  return (
    <div className="cms-content cms-content-narrow">
      <CmsTopbar
        title={series ? "Edit series" : "New series"}
        crumbs={[{ label: "Stories", href: "/admin/stories" }]}
      />
      <SeriesForm
        mode={series ? "edit" : "create"}
        initial={{
          title: series?.title ?? "",
          slug: series?.slug ?? "",
          summary: series?.summary ?? "",
          authorNote: series?.authorNote ?? "",
          status:
            series?.status === "published" || series?.status === "hidden"
              ? series.status
              : "draft",
        }}
        onSubmit={onSubmit}
      />
      {series ? (
        <CmsDeleteZone
          target={{
            kind: "series",
            id: series.id,
            title: series.title,
            storyCount: storyCount ?? 0,
            backHref: "/admin/stories",
          }}
        />
      ) : null}
    </div>
  );
}

function TagFormView({
  tag,
  onSubmit,
}: {
  tag?: CmsTag;
  onSubmit: (values: TagFormValues) => Promise<void>;
}) {
  return (
    <div className="cms-content cms-content-narrow">
      <CmsTopbar
        title={tag ? "Edit tag" : "New tag"}
        crumbs={[{ label: "Tags", href: "/admin/tags" }]}
      />
      <TagForm
        mode={tag ? "edit" : "create"}
        initial={{
          kind: tag?.kind ?? "genre",
          name: tag?.name ?? "",
          slug: tag?.slug ?? "",
          description: tag?.description ?? "",
          authorNote: tag?.authorNote ?? "",
        }}
        onSubmit={onSubmit}
      />
    </div>
  );
}

function StoryFormView({
  story,
  dashboard,
  onSubmit,
}: {
  story?: CmsStory;
  dashboard: CmsDashboard;
  onSubmit: (values: StoryFormValues, coverFile?: File, visionFile?: File) => Promise<void>;
}) {
  const genreTags = dashboard.tags.filter((tag) => tag.kind === "genre");
  const tropeTags = dashboard.tags.filter((tag) => tag.kind === "trope");
  const warningTags = dashboard.tags.filter((tag) => tag.kind === "warning");

  const form = (
    <StoryMetadataForm
      mode={story ? "edit" : "create"}
      initial={{
        title: story?.title ?? "",
        slug: story?.slug ?? "",
        subtitle: story?.subtitle ?? "",
        synopsis: story?.synopsis ?? "",
        authorNote: story?.authorNote ?? "",
        status: storyStatusForForm(story?.status),
        seriesSlug: story?.seriesSlug ?? "",
        featured: story?.featured ?? false,
        oneShot: story?.oneShot ?? false,
        coverUrl: story?.coverUrl,
        visionUrl: story?.visionUrl,
        tagSlugs: story?.tagSlugs ?? [],
        warningSlugs: story?.warningSlugs ?? [],
      }}
      seriesOptions={dashboard.series.map((series) => ({
        slug: series.slug,
        title: series.title,
      }))}
      genreTags={genreTags}
      tropeTags={tropeTags}
      warningTags={warningTags}
      onSubmit={onSubmit}
    />
  );

  if (!story) {
    return (
      <div className="cms-content cms-content-narrow">
        <CmsTopbar title="New story" crumbs={[{ label: "Stories", href: "/admin/stories" }]} />
        {form}
      </div>
    );
  }

  return (
    <div className="cms-content">
      <StoryHeader story={story} dashboard={dashboard} tab="details" />
      <div className="cms-story-pane-narrow">
        {form}
        <CmsDeleteZone
          target={{
            kind: "story",
            id: story.id,
            title: story.title,
            chapterIds: story.chapters.map((chapter) => chapter.id),
            backHref: "/admin/stories",
          }}
        />
      </div>
    </div>
  );
}

type StoryTab = "chapters" | "details" | "comments";

/**
 * Header shared by every page inside one story: where it sits (series),
 * whether readers can see it, and tabs for its chapters, details, comments.
 */
function StoryHeader({
  story,
  dashboard,
  tab,
}: {
  story: CmsStory;
  dashboard: CmsDashboard;
  tab: StoryTab;
}) {
  const base = `/admin/stories/${story.slug}`;
  const only = oneShotChapter(story);
  const state = storyLiveState(story);
  const commentCount = dashboard.comments.filter(
    (comment) => comment.storySlug === story.slug && comment.status !== "deleted",
  ).length;
  const crumbs: Crumb[] = [{ label: "Stories", href: "/admin/stories" }];
  if (story.seriesTitle && story.seriesSlug) {
    crumbs.push({ label: `Series: ${story.seriesTitle}`, href: `/admin/series/${story.seriesSlug}` });
  }
  const tabs: { key: StoryTab; label: string; href: string }[] = [
    {
      key: "chapters",
      label: only ? "Story" : `Chapters (${story.chapters.length})`,
      href: adminStoryHref(story),
    },
    { key: "details", label: "Details & tags", href: `${base}/details` },
    {
      key: "comments",
      label: commentCount ? `Comments (${commentCount})` : "Comments",
      href: `${base}/comments`,
    },
  ];

  return (
    <>
      <CmsTopbar
        title={story.title}
        crumbs={crumbs}
        actions={
          <>
            {storyIsPublic(story) ? (
              <a className="cms-btn" href={`/stories/${story.slug}`} target="_blank" rel="noreferrer">
                View on site ↗
              </a>
            ) : null}
            <Link
              className="cms-btn is-primary"
              href={only ? adminStoryHref(story) : `${base}/chapters/new`}
            >
              {only ? "Edit story" : story.oneShot && story.chapters.length === 0 ? "Write the story" : "New chapter"}
            </Link>
          </>
        }
      />
      <div className="cms-story-head">
        <div className="cms-story-head-status">
          <LiveBadge state={state} size="lg" />
          <span className="cms-story-head-detail">{state.detail}</span>
        </div>
        <p className="cms-story-head-meta">
          {only ? "One-shot" : `${story.chapters.length} chapter${story.chapters.length === 1 ? "" : "s"}`}
          <span className="meta-sep" aria-hidden="true">·</span>
          {formatWordCount(sumWords(story.chapters))}
          {story.counts.draft > 0 && !only ? (
            <>
              <span className="meta-sep" aria-hidden="true">·</span>
              <span className="cms-story-flag">{story.counts.draft} unpublished</span>
            </>
          ) : null}
        </p>
        <nav className="cms-tabs" aria-label="Story sections">
          {tabs.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              className={`cms-tab${tab === item.key ? " is-active" : ""}`}
              aria-current={tab === item.key ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}

function StoryChaptersView({
  story,
  dashboard,
  onReorder,
}: {
  story: CmsStory;
  dashboard: CmsDashboard;
  onReorder: (chapterIds: string[]) => Promise<void>;
}) {
  const router = useRouter();
  const target = oneShotChapter(story) ? adminStoryHref(story) : undefined;
  useEffect(() => {
    if (target) router.replace(target);
  }, [router, target]);
  if (target) return <LoadingCms />;

  return (
    <div className="cms-content">
      <StoryHeader story={story} dashboard={dashboard} tab="chapters" />
      {story.chapters.length > 0 ? (
        <SortableChapters
          key={story.chapters
            .map((chapter) => `${chapter.id}:${chapter.sortOrder}`)
            .join("|")}
          storySlug={story.slug}
          chapters={story.chapters}
          onReorder={onReorder}
        />
      ) : (
        <CmsEmpty
          title="No chapters yet"
          actions={[
            {
              href: `/admin/stories/${story.slug}/chapters/new`,
              label: "Write the first chapter",
              primary: true,
            },
          ]}
        >
          Draft chapters are private until published or scheduled.
        </CmsEmpty>
      )}
    </div>
  );
}

function ChapterFormView({
  story,
  dashboard,
  chapter,
  chapterBlocks,
  onSave,
  onPublish,
  onSchedule,
}: {
  story: CmsStory;
  dashboard: CmsDashboard;
  chapter?: CmsChapter;
  chapterBlocks?: ChapterEditorData["blocks"];
  onSave: ComponentProps<typeof ChapterEditor>["onSave"];
  onPublish?: ComponentProps<typeof ChapterEditor>["onPublish"];
  onSchedule?: ComponentProps<typeof ChapterEditor>["onSchedule"];
}) {
  const data: ChapterEditorData = chapter
    ? {
        title: chapter.title,
        slug: chapter.slug,
        summary: chapter.summary,
        songUrl: chapter.songUrl ?? "",
        songLabel: chapter.songLabel ?? "",
        photos: chapter.photos ?? [],
        status:
          chapter.status === "archived"
            ? "hidden"
            : (chapter.status as ChapterEditorData["status"]),
        scheduledFor: chapter.scheduledFor,
        publishedAt: chapter.publishedAt,
        blocks: chapterBlocks ?? [],
      }
    : {
        title: "",
        slug: "",
        summary: "",
        songUrl: "",
        songLabel: "",
        photos: [],
        status: "draft",
        blocks: [],
      };
  const canPublishOrSchedule = chapter
    ? canUseStandardPublishingActions(chapter.status)
    : false;

  const base = `/admin/stories/${story.slug}`;
  const only = chapter ? oneShotChapter(story) : undefined;
  const index = chapter ? story.chapters.findIndex((item) => item.id === chapter.id) : -1;
  const previous = index > 0 ? story.chapters[index - 1] : undefined;
  const next = index >= 0 && index < story.chapters.length - 1 ? story.chapters[index + 1] : undefined;
  const state = chapter
    ? chapterLiveState(chapter, story)
    : {
        tone: "private" as const,
        label: "Not live",
        detail: "New chapter. Only you can see it until you publish or schedule it.",
      };
  const storyState = storyLiveState(story);
  const crumbs: Crumb[] = [{ label: "Stories", href: "/admin/stories" }];
  if (story.seriesTitle && story.seriesSlug) {
    crumbs.push({ label: story.seriesTitle, href: `/admin/series/${story.seriesSlug}` });
  }
  if (!only) crumbs.push({ label: story.title, href: base });

  return (
    <div className="cms-content cms-content-chapter-form">
      <CmsTopbar
        title={only ? story.title : chapter ? chapter.title : "New chapter"}
        crumbs={crumbs}
        actions={
          <>
            {previous ? (
              <Link
                className="cms-btn is-sm"
                href={`${base}/chapters/${previous.slug}`}
                title={`Previous: ${previous.title}`}
              >
                ← Previous
              </Link>
            ) : null}
            {next ? (
              <Link
                className="cms-btn is-sm"
                href={`${base}/chapters/${next.slug}`}
                title={`Next: ${next.title}`}
              >
                Next →
              </Link>
            ) : null}
            {only ? (
              <>
                <Link className="cms-btn is-sm" href={`${base}/details`}>
                  Details &amp; tags
                </Link>
                <Link className="cms-btn is-sm" href={`${base}/comments`}>
                  Comments
                </Link>
              </>
            ) : (
              <Link className="cms-btn is-sm" href={base}>
                All chapters
              </Link>
            )}
          </>
        }
      />
      <div className={`cms-chapter-banner is-${state.tone}`} role="status">
        <LiveBadge state={state} size="lg" />
        <span className="cms-chapter-banner-text">
          {state.detail}
          {chapter && index >= 0 && !only ? (
            <span className="cms-chapter-banner-pos">
              {" "}Chapter {index + 1} of {story.chapters.length} in <b>{story.title}</b>
              {storyState.tone !== "live" ? ` (story ${storyState.label.toLowerCase()})` : ""}.
            </span>
          ) : null}
        </span>
      </div>
      <ChapterEditor
        key={chapter?.id ?? "new"}
        mode={chapter ? "edit" : "create"}
        storySlug={story.slug}
        data={data}
        onSave={onSave}
        onPublish={canPublishOrSchedule ? onPublish : undefined}
        onSchedule={canPublishOrSchedule ? onSchedule : undefined}
      />
      {chapter ? (
        <div className="cms-story-pane-narrow">
          <CmsDeleteZone
            target={{
              kind: "chapter",
              id: chapter.id,
              title: chapter.title,
              backHref: base,
            }}
          />
        </div>
      ) : null}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="cms-stat">
      <span>{label}</span>
      <strong>{value.toLocaleString()}</strong>
    </div>
  );
}

function storyStatusForForm(status: CmsStory["status"] | undefined): StoryStatusValue {
  if (status === "ongoing" || status === "completed" || status === "hidden") {
    return status;
  }
  return "draft";
}
