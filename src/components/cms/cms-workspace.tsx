"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, type ComponentProps } from "react";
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
  formatScheduledDateTime,
  formatWordCount,
} from "@/lib/format";
import { CmsEmpty } from "./cms-empty";
import { CmsStatus } from "./cms-status";
import { CmsTopbar } from "./cms-topbar";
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

type CmsWorkspaceProps =
  | { view: "dashboard" | "stories" | "series" | "tags" | "social" | "comments" | "chapters" | "drafts" | "scheduled" }
  | { view: "seriesForm"; seriesSlug?: string }
  | { view: "storyForm"; storySlug?: string }
  | { view: "storyChapters"; storySlug: string }
  | { view: "chapterForm"; storySlug: string; chapterSlug?: string }
  | { view: "tagForm"; tagSlug?: string };

export function CmsWorkspace(props: CmsWorkspaceProps) {
  const { isAuthenticated } = useConvexAuth();
  const dashboard = useQuery(
    cmsRefs.getDashboard,
    isAuthenticated ? {} : "skip",
  );
  const chapterBlocksArgs =
    props.view === "chapterForm" && props.chapterSlug
      ? { storySlug: props.storySlug, chapterSlug: props.chapterSlug }
      : null;
  const chapterBlocks = useQuery(
    cmsRefs.getChapterBlocks,
    isAuthenticated && chapterBlocksArgs ? chapterBlocksArgs : "skip",
  );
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

  async function saveStory(values: StoryFormValues, file?: File, id?: string) {
    const coverAssetId = await uploadCover(file);
    const args: StorySaveArgs = {
      id,
      title: values.title,
      slug: values.slug,
      subtitle: values.subtitle,
      synopsis: values.synopsis,
      status: values.status,
      seriesSlug: values.seriesSlug || undefined,
      featured: values.featured,
      tagSlugs: values.tagSlugs,
      warningSlugs: values.warningSlugs,
      coverAssetId,
      removeCover: values.removeCover,
    };
    const result = await upsertStory(args);
    router.push(`/admin/stories/${result.slug}`);
  }

  async function saveChapter(
    payload: ChapterSavePayload,
    storySlug: string,
    chapterId?: string,
  ) {
    const result = await upsertChapterDraft({
      id: chapterId,
      storySlug,
      title: payload.title,
      slug: payload.slug,
      summary: payload.summary,
      blocks: payload.blocks,
      wordCount: payload.wordCount,
    });
    router.push(`/admin/stories/${storySlug}/chapters/${result.slug}`);
  }

  if (props.view === "dashboard") {
    return <DashboardView dashboard={dashboard} />;
  }
  if (props.view === "stories") {
    return <StoriesView stories={dashboard.stories} />;
  }
  if (props.view === "series") {
    return <SeriesView series={dashboard.series} />;
  }
  if (props.view === "tags") {
    return <TagsView tags={dashboard.tags} />;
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
  if (props.view === "chapters") {
    return <ChaptersView title="Chapters" chapters={dashboard.chapters} />;
  }
  if (props.view === "drafts") {
    return <ChaptersView title="Drafts" chapters={dashboard.drafts} />;
  }
  if (props.view === "scheduled") {
    return <ChaptersView title="Scheduled" chapters={dashboard.scheduled} />;
  }
  if (props.view === "seriesForm") {
    const series = props.seriesSlug
      ? dashboard.series.find((item) => item.slug === props.seriesSlug)
      : undefined;
    if (props.seriesSlug && !series) return <MissingCms />;
    return (
      <SeriesFormView
        series={series}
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
        onSubmit={(values, file) => saveStory(values, file, story?.id)}
      />
    );
  }
  if (props.view === "storyChapters") {
    const story = dashboard.stories.find((item) => item.slug === props.storySlug);
    if (!story) return <MissingCms />;
    return (
      <StoryChaptersView
        story={story}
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
        title="Dashboard"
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
        <Stat label="Drafts" value={dashboard.totals.drafts} />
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

function StoriesView({ stories }: { stories: CmsStory[] }) {
  return (
    <div className="cms-content">
      <CmsTopbar
        title="Stories"
        actions={
          <Link className="cms-btn is-primary" href="/admin/stories/new">
            New story
          </Link>
        }
      />
      {stories.length > 0 ? (
        <StoriesRows stories={stories} />
      ) : (
        <CmsEmpty
          title="No stories"
          actions={[{ href: "/admin/stories/new", label: "Create story", primary: true }]}
        >
          Story metadata, cover art, tags, warnings, and chapter links live here.
        </CmsEmpty>
      )}
    </div>
  );
}

function SeriesView({ series }: { series: CmsSeries[] }) {
  return (
    <div className="cms-content">
      <CmsTopbar
        title="Series"
        actions={
          <Link className="cms-btn is-primary" href="/admin/series/new">
            New series
          </Link>
        }
      />
      {series.length > 0 ? (
        <div className="cms-rows cms-rows--series">
          <div className="cms-rows__head">
            <span>Series</span>
            <span>Stories</span>
            <span>Status</span>
            <span>Updated</span>
            <span className="cms-rowhead-end">Manage</span>
          </div>
          {series.map((item) => (
            <div className="cms-rows__row" key={item.id}>
              <div className="cms-c-title">
                <Link className="cms-c-titlelink" href={`/admin/series/${item.slug}`}>
                  {item.title}
                </Link>
                <div className="cms-c-sub">{item.summary || "No summary"}</div>
              </div>
              <span className="cms-c-muted" data-cell="Stories">
                {item.storyCount}
              </span>
              <CmsStatus status={item.status} cellLabel="Status" />
              <span className="cms-c-muted" data-cell="Updated">
                {formatDate(item.updatedAt)}
              </span>
              <div className="cms-c-actions">
                <Link className="cms-btn is-sm" href={`/admin/series/${item.slug}`}>
                  Edit
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <CmsEmpty
          title="No series"
          actions={[{ href: "/admin/series/new", label: "Create series", primary: true }]}
        >
          Standalone stories are fine. Add a series when stories need a shared shelf.
        </CmsEmpty>
      )}
    </div>
  );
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
  onReviewed,
  onUpdate,
  onStatus,
}: {
  comments: CmsComment[];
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
      <CmsTopbar title="Comments" />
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

function ChaptersView({
  title,
  chapters,
}: {
  title: string;
  chapters: CmsChapter[];
}) {
  return (
    <div className="cms-content">
      <CmsTopbar title={title} />
      {chapters.length > 0 ? (
        <ChapterRows chapters={chapters} />
      ) : (
        <CmsEmpty title={`No ${title.toLowerCase()}`}>Nothing in this queue.</CmsEmpty>
      )}
    </div>
  );
}

function ChapterRows({ chapters }: { chapters: CmsChapter[] }) {
  return (
    <div className="cms-rows cms-rows--chapters">
      <div className="cms-rows__head">
        <span>Chapter</span>
        <span>Words</span>
        <span>Status</span>
        <span>Updated</span>
        <span className="cms-rowhead-end">Manage</span>
      </div>
      {chapters.map((chapter) => (
        <div className="cms-rows__row" key={chapter.id}>
          <div className="cms-c-title">
            <Link
              className="cms-c-titlelink"
              href={`/admin/stories/${chapter.storySlug}/chapters/${chapter.slug}`}
            >
              {chapter.title}
            </Link>
            <div className="cms-c-sub">
              <Link href={`/admin/stories/${chapter.storySlug}`}>{chapter.storyTitle}</Link>
              {chapter.scheduledFor ? (
                <>
                  <span className="meta-sep" aria-hidden="true">
                    /
                  </span>
                  <span>Scheduled {formatScheduledDateTime(chapter.scheduledFor)}</span>
                </>
              ) : null}
            </div>
          </div>
          <span className="cms-c-muted" data-cell="Words">
            {formatWordCount(chapter.wordCount ?? 0)}
          </span>
          <CmsStatus status={chapter.status} cellLabel="Status" />
          <span className="cms-c-muted" data-cell="Updated">
            {formatDate(chapter.updatedAt)}
          </span>
          <div className="cms-c-actions">
            <Link
              className="cms-btn is-sm"
              href={`/admin/stories/${chapter.storySlug}/chapters/${chapter.slug}`}
            >
              Edit
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}

function SeriesFormView({
  series,
  onSubmit,
}: {
  series?: CmsSeries;
  onSubmit: (values: SeriesFormValues) => Promise<void>;
}) {
  return (
    <div className="cms-content cms-content-narrow">
      <CmsTopbar
        title={series ? "Edit series" : "New series"}
        crumbs={[{ label: "Series", href: "/admin/series" }]}
      />
      <SeriesForm
        mode={series ? "edit" : "create"}
        initial={{
          title: series?.title ?? "",
          slug: series?.slug ?? "",
          summary: series?.summary ?? "",
          status:
            series?.status === "published" || series?.status === "hidden"
              ? series.status
              : "draft",
        }}
        onSubmit={onSubmit}
      />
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
  onSubmit: (values: StoryFormValues, coverFile?: File) => Promise<void>;
}) {
  const genreTags = dashboard.tags.filter((tag) => tag.kind === "genre");
  const tropeTags = dashboard.tags.filter((tag) => tag.kind === "trope");
  const warningTags = dashboard.tags.filter((tag) => tag.kind === "warning");

  return (
    <div className="cms-content cms-content-narrow">
      <CmsTopbar
        title={story ? "Edit story" : "New story"}
        crumbs={[{ label: "Stories", href: "/admin/stories" }]}
      />
      <StoryMetadataForm
        mode={story ? "edit" : "create"}
        initial={{
          title: story?.title ?? "",
          slug: story?.slug ?? "",
          subtitle: story?.subtitle ?? "",
          synopsis: story?.synopsis ?? "",
          status: storyStatusForForm(story?.status),
          seriesSlug: story?.seriesSlug ?? "",
          featured: story?.featured ?? false,
          coverUrl: story?.coverUrl,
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
    </div>
  );
}

function StoryChaptersView({
  story,
  onReorder,
}: {
  story: CmsStory;
  onReorder: (chapterIds: string[]) => Promise<void>;
}) {
  return (
    <div className="cms-content">
      <CmsTopbar
        title={`${story.title} chapters`}
        crumbs={[
          { label: "Stories", href: "/admin/stories" },
          { label: story.title, href: `/admin/stories/${story.slug}` },
        ]}
        actions={
          <Link
            className="cms-btn is-primary"
            href={`/admin/stories/${story.slug}/chapters/new`}
          >
            New chapter
          </Link>
        }
      />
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
          title="No chapters"
          actions={[
            {
              href: `/admin/stories/${story.slug}/chapters/new`,
              label: "Create chapter",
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
  chapter,
  chapterBlocks,
  onSave,
  onPublish,
  onSchedule,
}: {
  story: CmsStory;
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
        status: "draft",
        blocks: [],
      };
  const canPublishOrSchedule = chapter
    ? canUseStandardPublishingActions(chapter.status)
    : false;

  return (
    <div className="cms-content cms-content-chapter-form">
      <CmsTopbar
        title={chapter ? "Edit chapter" : "New chapter"}
        crumbs={[
          { label: "Stories", href: "/admin/stories" },
          { label: story.title, href: `/admin/stories/${story.slug}` },
          { label: "Chapters", href: `/admin/stories/${story.slug}/chapters` },
        ]}
      />
      <ChapterEditor
        key={chapter?.id ?? "new"}
        mode={chapter ? "edit" : "create"}
        storySlug={story.slug}
        data={data}
        onSave={onSave}
        onPublish={canPublishOrSchedule ? onPublish : undefined}
        onSchedule={canPublishOrSchedule ? onSchedule : undefined}
      />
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
