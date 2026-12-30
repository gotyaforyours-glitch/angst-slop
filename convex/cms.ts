import {
  internalMutationGeneric,
  makeFunctionReference,
  mutationGeneric,
  queryGeneric,
} from "convex/server";
import type {
  FunctionReference,
  GenericDataModel,
  GenericMutationCtx,
  GenericQueryCtx,
  UserIdentity,
} from "convex/server";
import { v, type GenericId, type Value } from "convex/values";
import {
  assertCanPublishNow,
  assertCanScheduleChapter,
  type ContentStatus,
} from "../src/lib/cms-rules";
import { validateCommentBody } from "../src/lib/comments";

type QueryCtx = GenericQueryCtx<GenericDataModel>;
type MutationCtx = GenericMutationCtx<GenericDataModel>;
type Doc = Record<string, unknown> & {
  _id: GenericId<string>;
  _creationTime: number;
};

type RichTextSpanDto = {
  text: string;
  marks?: ("bold" | "italic")[];
};

type ChapterBlockDto =
  | { type: "paragraph"; text: string; spans?: RichTextSpanDto[]; redacted?: boolean }
  | { type: "blockquote"; text: string; spans?: RichTextSpanDto[]; redacted?: boolean }
  | { type: "sceneBreak" };

const richTextSpanArg = v.object({
  text: v.string(),
  marks: v.optional(v.array(v.union(v.literal("bold"), v.literal("italic")))),
});

const chapterBlockArg = v.union(
  v.object({
    type: v.literal("paragraph"),
    text: v.string(),
    spans: v.optional(v.array(richTextSpanArg)),
    redacted: v.optional(v.boolean()),
  }),
  v.object({
    type: v.literal("blockquote"),
    text: v.string(),
    spans: v.optional(v.array(richTextSpanArg)),
    redacted: v.optional(v.boolean()),
  }),
  v.object({ type: v.literal("sceneBreak") }),
);

const publishScheduledChapterRef = makeFunctionReference<
  "mutation",
  { scheduledPublishId: GenericId<"scheduledPublishes"> },
  void
>("cms:publishScheduledChapter") as unknown as FunctionReference<
  "mutation",
  "internal",
  { scheduledPublishId: GenericId<"scheduledPublishes"> },
  void
>;

export const getDashboard = queryGeneric({
  handler: async (ctx) => {
    const identity = await requireAuthorIdentity(ctx);
    const [seriesDocs, tagDocs, storyDocs, chapterDocs, coverDocs, socialDocs, commentDocs] =
      await Promise.all([
        collect(ctx, "series"),
        collect(ctx, "tags"),
        collect(ctx, "stories"),
        collect(ctx, "chapters"),
        collect(ctx, "coverAssets"),
        collect(ctx, "socialAccounts"),
        collect(ctx, "comments"),
      ]);
    const bulletinDocs = (await collect(ctx, "bulletinPosts")).sort(
      (a, b) => (b.createdAt as number) - (a.createdAt as number),
    );

    const seriesById = new Map(seriesDocs.map((doc) => [String(doc._id), doc]));
    const tagById = new Map(tagDocs.map((doc) => [String(doc._id), doc]));
    const chaptersByStory = groupBy(chapterDocs, (doc) => idString(doc, "storyId"));
    const coverById = new Map(coverDocs.map((doc) => [String(doc._id), doc]));
    const storiesById = new Map(storyDocs.map((doc) => [String(doc._id), doc]));
    const chaptersById = new Map(chapterDocs.map((doc) => [String(doc._id), doc]));
    const coverUrls = await buildCoverUrls(ctx, coverDocs);

    const cmsSeries = seriesDocs
      .map((doc) => ({
        id: String(doc._id),
        title: stringField(doc, "title"),
        slug: stringField(doc, "slug"),
        summary: optionalStringField(doc, "description") ?? "",
        authorNote: optionalStringField(doc, "authorNote") ?? "",
        status: enumString(doc, "status", "draft"),
        storyCount: storyDocs.filter(
          (story) => idString(story, "seriesId") === String(doc._id),
        ).length,
        updatedAt: isoField(doc, "updatedAt"),
      }))
      .sort((first, second) => first.title.localeCompare(second.title));

    const cmsTags = tagDocs
      .map((doc) => ({
        id: String(doc._id),
        kind: enumString(doc, "kind", "genre"),
        name: stringField(doc, "name"),
        label: stringField(doc, "name"),
        slug: stringField(doc, "slug"),
        description: optionalStringField(doc, "description") ?? "",
        authorNote: optionalStringField(doc, "authorNote") ?? "",
        storyCount: storyDocs.filter(
          (story) =>
            idsField(story, "tagIds").includes(String(doc._id)) ||
            idsField(story, "warningTagIds").includes(String(doc._id)),
        ).length,
        updatedAt: isoField(doc, "updatedAt"),
      }))
      .sort((first, second) => first.name.localeCompare(second.name));

    const stories = await Promise.all(
      storyDocs.map(async (story) =>
        storyDto(
          ctx,
          story,
          chaptersByStory.get(String(story._id)) ?? [],
          seriesById,
          tagById,
          coverById,
          coverUrls,
        ),
      ),
    );

    const sortedStories = stories.sort(
      (first, second) =>
        new Date(second.updatedAt).getTime() - new Date(first.updatedAt).getTime(),
    );
    const chapters = sortedStories.flatMap((story) => story.chapters);

    return {
      author: {
        clerkUserId: identity.subject,
        email: identity.email,
        name: identity.name,
      },
      stories: sortedStories,
      series: cmsSeries,
      tags: cmsTags,
      socialAccounts: socialDocs.sort(bySortOrder).map(socialDto),
      bulletin: bulletinDocs.map((doc) => ({
        id: String(doc._id),
        title: optionalStringField(doc, "title") ?? "",
        body: stringField(doc, "body"),
        pinned: doc.pinned === true,
        visible: doc.visible === true,
        createdAt: isoField(doc, "createdAt"),
        updatedAt: isoField(doc, "updatedAt"),
      })),
      comments: commentDocs
        .map((doc) => commentDto(doc, seriesById, storiesById, chaptersById))
        .sort((first, second) =>
          new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime(),
        ),
      drafts: chapters.filter((chapter) => chapter.status === "draft"),
      scheduled: chapters
        .filter((chapter) => chapter.status === "scheduled")
        .sort((first, second) =>
          (first.scheduledFor ?? "").localeCompare(second.scheduledFor ?? ""),
        ),
      chapters,
      totals: {
        stories: sortedStories.length,
        series: cmsSeries.length,
        tags: cmsTags.length,
        drafts: chapters.filter((chapter) => chapter.status === "draft").length,
        scheduled: chapters.filter((chapter) => chapter.status === "scheduled").length,
        publishedChapters: chapters.filter(
          (chapter) => chapter.status === "published",
        ).length,
        unreviewedComments: commentDocs.filter(
          (comment) =>
            stringField(comment, "status") === "visible" &&
            comment.reviewed !== true,
        ).length,
      },
    };
  },
});

export const upsertSocialAccount = mutationGeneric({
  args: {
    id: v.optional(v.id("socialAccounts")),
    platform: v.string(),
    label: v.string(),
    url: v.string(),
    handle: v.optional(v.string()),
    visible: v.boolean(),
    sortOrder: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const { userId } = await requireAuthorUser(ctx);
    const now = Date.now();
    const label = requiredText(args.label, "LABEL_REQUIRED: social label is required.");
    const url = requiredUrl(args.url);
    const platform = cleanOptional(args.platform) ?? label;
    const existing = args.id ? await getDoc(ctx, args.id) : null;
    if (existing && idString(existing, "authorId") !== String(userId)) {
      throw new Error("SOCIAL_NOT_FOUND: social account was not found.");
    }

    const patch = {
      authorId: userId,
      platform,
      label,
      url,
      handle: cleanOptional(args.handle),
      visible: args.visible,
      sortOrder:
        typeof args.sortOrder === "number"
          ? args.sortOrder
          : optionalNumberField(existing, "sortOrder") ?? now,
      updatedAt: now,
    };

    if (args.id) {
      await ctx.db.patch(args.id, stripUndefined(patch));
      return { id: args.id };
    }

    const id = await ctx.db.insert("socialAccounts", {
      ...stripUndefined(patch),
      createdAt: now,
    });
    return { id };
  },
});

export const deleteSocialAccount = mutationGeneric({
  args: { id: v.id("socialAccounts") },
  handler: async (ctx, args) => {
    const { userId } = await requireAuthorUser(ctx);
    const existing = await getDoc(ctx, args.id);
    if (!existing || idString(existing, "authorId") !== String(userId)) {
      throw new Error("SOCIAL_NOT_FOUND: social account was not found.");
    }
    await ctx.db.delete(args.id);
    return { ok: true };
  },
});

export const getNavCounts = queryGeneric({
  handler: async (ctx) => {
    await requireAuthorIdentity(ctx);
    const [chapterDocs, commentDocs] = await Promise.all([
      collect(ctx, "chapters"),
      collect(ctx, "comments"),
    ]);
    return {
      drafts: chapterDocs.filter(
        (chapter) => stringField(chapter, "status") === "draft",
      ).length,
      scheduled: chapterDocs.filter(
        (chapter) => stringField(chapter, "status") === "scheduled",
      ).length,
      comments: commentDocs.filter(
        (comment) =>
          stringField(comment, "status") === "visible" &&
          comment.reviewed !== true,
      ).length,
    };
  },
});

export const markCommentReviewed = mutationGeneric({
  args: { id: v.id("comments") },
  handler: async (ctx, args) => {
    await requireAuthorIdentity(ctx);
    await patchExistingComment(ctx, args.id, {
      reviewed: true,
      updatedAt: Date.now(),
    });
    return { ok: true };
  },
});

export const updateComment = mutationGeneric({
  args: {
    id: v.id("comments"),
    body: v.string(),
  },
  handler: async (ctx, args) => {
    await requireAuthorIdentity(ctx);
    const validation = validateCommentBody(args.body);
    if (!validation.ok) {
      throw new Error(`COMMENT_INVALID: ${validation.message}`);
    }
    const now = Date.now();
    await patchExistingComment(ctx, args.id, {
      body: validation.body,
      editedAt: now,
      updatedAt: now,
    });
    return { ok: true };
  },
});

export const setCommentStatus = mutationGeneric({
  args: {
    id: v.id("comments"),
    status: v.union(v.literal("visible"), v.literal("hidden"), v.literal("deleted")),
  },
  handler: async (ctx, args) => {
    await requireAuthorIdentity(ctx);
    const now = Date.now();
    const patch: Record<string, Value | undefined> = {
      status: args.status,
      updatedAt: now,
    };
    if (args.status === "hidden") {
      patch.hiddenAt = now;
    }
    if (args.status === "deleted") {
      patch.deletedAt = now;
    }
    await patchExistingComment(ctx, args.id, patch);
    return { ok: true };
  },
});

export const getChapterBlocks = queryGeneric({
  args: {
    storySlug: v.string(),
    chapterSlug: v.string(),
  },
  handler: async (ctx, args) => {
    await requireAuthorIdentity(ctx);
    const story = await findBySlug(ctx, "stories", normalizeSlug(args.storySlug));
    if (!story) {
      return null;
    }
    const chapter = (await chaptersForStory(ctx, String(story._id))).find(
      (item) => stringField(item, "slug") === normalizeSlug(args.chapterSlug),
    );
    if (!chapter) {
      return null;
    }
    const blocks = (await ctx.db
      .query("chapterBlocks")
      .withIndex("by_chapter_order", (query) =>
        query.eq("chapterId", chapter._id as GenericId<"chapters">),
      )
      .collect()) as Doc[];
    return {
      blocks: blocks.sort(bySortOrder).map(blockFromDoc),
    };
  },
});

export const upsertSeries = mutationGeneric({
  args: {
    id: v.optional(v.id("series")),
    title: v.string(),
    slug: v.string(),
    summary: v.optional(v.string()),
    authorNote: v.optional(v.string()),
    status: v.union(
      v.literal("draft"),
      v.literal("published"),
      v.literal("hidden"),
      v.literal("archived"),
    ),
  },
  handler: async (ctx, args) => {
    const { userId } = await requireAuthorUser(ctx);
    const now = Date.now();
    const slug = normalizeSlug(args.slug);
    if (!slug) {
      throw new Error("SLUG_REQUIRED: series slug is required.");
    }
    const title = requiredText(args.title, "TITLE_REQUIRED: series title is required.");
    await assertSlugAvailable(ctx, "series", slug, args.id);

    const patch = {
      authorId: userId,
      title,
      slug,
      description: cleanOptional(args.summary),
      authorNote: cleanOptional(args.authorNote),
      status: args.status,
      updatedAt: now,
    };

    if (args.id) {
      await ctx.db.patch(args.id, patch);
      return { id: args.id, slug };
    }

    const id = await ctx.db.insert("series", stripUndefined({
      ...patch,
      sortOrder: now,
      createdAt: now,
    }));
    return { id, slug };
  },
});

export const upsertTag = mutationGeneric({
  args: {
    id: v.optional(v.id("tags")),
    kind: v.union(v.literal("genre"), v.literal("trope"), v.literal("warning")),
    name: v.string(),
    slug: v.string(),
    description: v.optional(v.string()),
    authorNote: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId } = await requireAuthorUser(ctx);
    const now = Date.now();
    const slug = normalizeSlug(args.slug);
    if (!slug) {
      throw new Error("SLUG_REQUIRED: tag slug is required.");
    }
    const name = requiredText(args.name, "NAME_REQUIRED: tag name is required.");
    await assertSlugAvailable(ctx, "tags", slug, args.id);

    const patch = {
      authorId: userId,
      kind: args.kind,
      name,
      slug,
      description: cleanOptional(args.description),
      authorNote: cleanOptional(args.authorNote),
      updatedAt: now,
    };

    if (args.id) {
      await ctx.db.patch(args.id, patch);
      return { id: args.id, slug };
    }

    const id = await ctx.db.insert("tags", stripUndefined({ ...patch, createdAt: now }));
    return { id, slug };
  },
});

export const generateCoverUploadUrl = mutationGeneric({
  handler: async (ctx) => {
    await requireAuthorUser(ctx);
    return ctx.storage.generateUploadUrl();
  },
});

export const registerCoverAsset = mutationGeneric({
  args: {
    storageId: v.id("_storage"),
    fileName: v.optional(v.string()),
    contentType: v.optional(v.string()),
    altText: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId } = await requireAuthorUser(ctx);
    const now = Date.now();
    const id = await ctx.db.insert("coverAssets", stripUndefined({
      storageId: args.storageId,
      uploadedBy: userId,
      fileName: cleanOptional(args.fileName),
      contentType: cleanOptional(args.contentType),
      altText: cleanOptional(args.altText),
      createdAt: now,
      updatedAt: now,
    }));
    const url = (await ctx.storage.getUrl(args.storageId)) ?? undefined;
    return { id, url };
  },
});

export const upsertStory = mutationGeneric({
  args: {
    id: v.optional(v.id("stories")),
    title: v.string(),
    slug: v.string(),
    subtitle: v.optional(v.string()),
    synopsis: v.string(),
    authorNote: v.optional(v.string()),
    status: v.union(
      v.literal("draft"),
      v.literal("ongoing"),
      v.literal("completed"),
      v.literal("hidden"),
      v.literal("archived"),
    ),
    seriesSlug: v.optional(v.string()),
    featured: v.boolean(),
    oneShot: v.optional(v.boolean()),
    tagSlugs: v.array(v.string()),
    warningSlugs: v.array(v.string()),
    coverAssetId: v.optional(v.id("coverAssets")),
    removeCover: v.optional(v.boolean()),
    visionAssetId: v.optional(v.id("coverAssets")),
    removeVision: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const { userId } = await requireAuthorUser(ctx);
    const now = Date.now();
    const slug = normalizeSlug(args.slug);
    if (!slug) {
      throw new Error("SLUG_REQUIRED: story slug is required.");
    }
    const title = requiredText(args.title, "TITLE_REQUIRED: story title is required.");
    const synopsis = requiredText(
      args.synopsis,
      "SYNOPSIS_REQUIRED: story synopsis is required.",
    );
    await assertSlugAvailable(ctx, "stories", slug, args.id);

    const seriesId = args.seriesSlug
      ? await findIdBySlug(ctx, "series", normalizeSlug(args.seriesSlug))
      : undefined;
    if (args.seriesSlug && !seriesId) {
      throw new Error("SERIES_NOT_FOUND: selected series was not found.");
    }

    const tagIds = await tagIdsForSlugs(ctx, args.tagSlugs);
    const warningTagIds = await tagIdsForSlugs(ctx, args.warningSlugs, "warning");
    const existing = args.id ? await getDoc(ctx, args.id) : null;
    const coverAssetId = args.removeCover
      ? undefined
      : args.coverAssetId ?? optionalId(existing, "coverAssetId");
    const visionAssetId = args.removeVision
      ? undefined
      : args.visionAssetId ?? optionalId(existing, "visionAssetId");

    const patch = {
      authorId: userId,
      seriesId,
      coverAssetId,
      visionAssetId,
      title,
      slug,
      subtitle: cleanOptional(args.subtitle),
      synopsis,
      authorNote: cleanOptional(args.authorNote),
      status: args.status,
      featured: args.featured,
      oneShot: args.oneShot ?? (existing as Record<string, unknown> | null)?.oneShot === true,
      tagIds,
      warningTagIds,
      updatedAt: now,
    };

    let storyId = args.id;
    if (storyId) {
      await ctx.db.patch(storyId, patch);
      if (args.removeCover && existing) {
        await deleteCoverAsset(
          ctx,
          optionalId(existing, "coverAssetId") as GenericId<"coverAssets"> | undefined,
        );
      }
      if (args.removeVision && existing) {
        await deleteCoverAsset(
          ctx,
          optionalId(existing, "visionAssetId") as GenericId<"coverAssets"> | undefined,
        );
      }
    } else {
      storyId = await ctx.db.insert("stories", stripUndefined({
        ...patch,
        sortOrder: now,
        publishedAt: isPublicStoryStatus(args.status) ? now : undefined,
        latestPublishedAt: undefined,
        createdAt: now,
      }));
    }

    await rewriteStoryTags(ctx, storyId, tagIds, warningTagIds, now);
    return { id: storyId, slug };
  },
});

export const upsertChapterDraft = mutationGeneric({
  args: {
    id: v.optional(v.id("chapters")),
    storySlug: v.string(),
    title: v.string(),
    slug: v.string(),
    summary: v.optional(v.string()),
    songUrl: v.optional(v.string()),
    songLabel: v.optional(v.string()),
    photoAssetIds: v.optional(v.array(v.id("coverAssets"))),
    blocks: v.array(chapterBlockArg),
    wordCount: v.number(),
  },
  handler: async (ctx, args) => {
    const { userId } = await requireAuthorUser(ctx);
    const now = Date.now();
    const story = await findBySlug(ctx, "stories", normalizeSlug(args.storySlug));
    if (!story) {
      throw new Error("STORY_NOT_FOUND: story was not found.");
    }

    const slug = normalizeSlug(args.slug);
    if (!slug) {
      throw new Error("SLUG_REQUIRED: chapter slug is required.");
    }
    const title = requiredText(
      args.title,
      "TITLE_REQUIRED: chapter title is required.",
    );
    await assertChapterSlugAvailable(ctx, String(story._id), slug, args.id);

    const existing = args.id ? await getDoc(ctx, args.id) : null;
    if (existing && idString(existing, "storyId") !== String(story._id)) {
      throw new Error("CHAPTER_STORY_MISMATCH: chapter does not belong to this story.");
    }
    const sortOrder =
      optionalNumberField(existing, "sortOrder") ??
      nextChapterSortOrder(await chaptersForStory(ctx, String(story._id)));

    const patch = {
      storyId: story._id as GenericId<"stories">,
      authorId: userId,
      title,
      slug,
      summary: cleanOptional(args.summary),
      songUrl: cleanOptional(args.songUrl),
      songLabel: cleanOptional(args.songLabel),
      photoAssetIds: chapterPhotos(args.photoAssetIds, existing),
      status: enumString(existing, "status", "draft"),
      sortOrder,
      wordCount: args.wordCount,
      updatedAt: now,
    };

    let chapterId = args.id;
    if (chapterId) {
      await ctx.db.patch(chapterId, patch);
    } else {
      chapterId = await ctx.db.insert("chapters", stripUndefined({
        ...patch,
        createdAt: now,
      }));
    }

    await rewriteChapterBlocks(ctx, chapterId, String(story._id), args.blocks, now);
    return { id: chapterId, slug };
  },
});

export const reorderChapters = mutationGeneric({
  args: {
    storySlug: v.string(),
    chapterIds: v.array(v.id("chapters")),
  },
  handler: async (ctx, args) => {
    await requireAuthorUser(ctx);
    const story = await findBySlug(ctx, "stories", normalizeSlug(args.storySlug));
    if (!story) {
      throw new Error("STORY_NOT_FOUND: story was not found.");
    }
    const chapters = await chaptersForStory(ctx, String(story._id));
    if (chapters.length !== args.chapterIds.length) {
      throw new Error("ORDER_MISMATCH: every chapter must be included.");
    }
    const uniqueIds = new Set(args.chapterIds.map(String));
    if (uniqueIds.size !== args.chapterIds.length) {
      throw new Error("ORDER_MISMATCH: chapter order cannot contain duplicates.");
    }
    const chapterById = new Map(chapters.map((chapter) => [String(chapter._id), chapter]));
    const now = Date.now();
    for (let index = 0; index < args.chapterIds.length; index += 1) {
      const chapterId = args.chapterIds[index];
      const chapter = chapterById.get(String(chapterId));
      if (!chapter) {
        throw new Error("ORDER_MISMATCH: ordered chapter not found.");
      }
      await ctx.db.patch(chapterId, { sortOrder: index + 1, updatedAt: now });
    }
    return { ok: true };
  },
});

export const publishChapterNow = mutationGeneric({
  args: {
    chapterId: v.id("chapters"),
  },
  handler: async (ctx, args) => {
    await requireAuthorUser(ctx);
    const chapter = await getDoc(ctx, args.chapterId);
    if (!chapter) {
      throw new Error("CHAPTER_NOT_FOUND: chapter was not found.");
    }
    assertCanPublishNow(chapterStatus(chapter));
    await publishChapter(ctx, args.chapterId, Date.now());
    return { ok: true };
  },
});

export const scheduleChapter = mutationGeneric({
  args: {
    chapterId: v.id("chapters"),
    scheduledFor: v.number(),
  },
  handler: async (ctx, args) => {
    const { userId } = await requireAuthorUser(ctx);
    const now = Date.now();
    if (!Number.isFinite(args.scheduledFor) || args.scheduledFor <= now) {
      throw new Error("INVALID_SCHEDULE_TIME: choose a future date and time.");
    }

    const chapter = await getDoc(ctx, args.chapterId);
    if (!chapter) {
      throw new Error("CHAPTER_NOT_FOUND: chapter was not found.");
    }
    assertCanScheduleChapter(chapterStatus(chapter));
    const storyId = optionalId(chapter, "storyId") as GenericId<"stories"> | undefined;
    if (!storyId) {
      throw new Error("STORY_NOT_FOUND: chapter story was not found.");
    }

    await cancelQueuedSchedules(ctx, args.chapterId, now);
    const scheduledPublishId = await ctx.db.insert("scheduledPublishes", {
      chapterId: args.chapterId,
      storyId,
      requestedBy: userId,
      scheduledFor: args.scheduledFor,
      status: "queued",
      createdAt: now,
      updatedAt: now,
    });
    const scheduledFunctionId = await ctx.scheduler.runAt(
      args.scheduledFor,
      publishScheduledChapterRef,
      { scheduledPublishId },
    );
    await ctx.db.patch(scheduledPublishId, { scheduledFunctionId, updatedAt: now });
    await ctx.db.patch(args.chapterId, {
      status: "scheduled",
      scheduledFor: args.scheduledFor,
      updatedAt: now,
    });
    return { ok: true, scheduledPublishId };
  },
});

export const publishScheduledChapter = internalMutationGeneric({
  args: {
    scheduledPublishId: v.id("scheduledPublishes"),
  },
  handler: async (ctx, args) => {
    const schedule = await getDoc(ctx, args.scheduledPublishId);
    if (!schedule || stringField(schedule, "status") !== "queued") {
      return;
    }
    const scheduledFor = optionalNumberField(schedule, "scheduledFor");
    if (!scheduledFor || scheduledFor > Date.now()) {
      return;
    }
    const chapterId = optionalId(schedule, "chapterId") as
      | GenericId<"chapters">
      | undefined;
    if (!chapterId) {
      await ctx.db.patch(args.scheduledPublishId, {
        status: "failed",
        failureReason: "Missing chapter ID.",
        updatedAt: Date.now(),
      });
      return;
    }
    await publishChapter(ctx, chapterId, scheduledFor);
    await ctx.db.patch(args.scheduledPublishId, {
      status: "completed",
      completedAt: Date.now(),
      updatedAt: Date.now(),
    });
  },
});

async function storyDto(
  ctx: QueryCtx,
  story: Doc,
  chapters: Doc[],
  seriesById: Map<string, Doc>,
  tagById: Map<string, Doc>,
  coverById: Map<string, Doc>,
  coverUrls: Map<string, string>,
) {
  const series = seriesById.get(idString(story, "seriesId"));
  const sortedChapters = chapters.sort(bySortOrder);
  const storySlug = stringField(story, "slug");
  const storyTitle = stringField(story, "title");
  const coverAssetId = idString(story, "coverAssetId");
  const cover = coverAssetId ? coverById.get(coverAssetId) : undefined;

  const cmsChapters = sortedChapters.map((chapter, index) => ({
    id: String(chapter._id),
    storyId: String(story._id),
    storySlug,
    storyTitle,
    title: stringField(chapter, "title"),
    slug: stringField(chapter, "slug"),
    summary: optionalStringField(chapter, "summary") ?? "",
    songUrl: optionalStringField(chapter, "songUrl") ?? "",
    songLabel: optionalStringField(chapter, "songLabel") ?? "",
    photos: (((chapter as Record<string, unknown>).photoAssetIds as string[] | undefined) ?? [])
      .map((id) => ({ id: String(id), url: coverUrls.get(String(id)) ?? "" }))
      .filter((photo) => photo.url),
    status: enumString(chapter, "status", "draft"),
    sortOrder: optionalNumberField(chapter, "sortOrder") ?? index + 1,
    position: index + 1,
    wordCount: optionalNumberField(chapter, "wordCount"),
    scheduledFor: isoOptional(chapter, "scheduledFor"),
    publishedAt: isoOptional(chapter, "publishedAt"),
    updatedAt: isoField(chapter, "updatedAt"),
    blocks: [],
  }));

  return {
    id: String(story._id),
    title: storyTitle,
    slug: storySlug,
    subtitle: optionalStringField(story, "subtitle") ?? "",
    synopsis: stringField(story, "synopsis"),
    authorNote: optionalStringField(story, "authorNote") ?? "",
    status: enumString(story, "status", "draft"),
    seriesId: series ? String(series._id) : undefined,
    seriesSlug: series ? stringField(series, "slug") : undefined,
    seriesTitle: series ? stringField(series, "title") : undefined,
    featured: story.featured === true,
    oneShot: story.oneShot === true,
    coverAssetId: cover ? String(cover._id) : undefined,
    coverUrl: cover ? coverUrls.get(String(cover._id)) : undefined,
    visionAssetId: idString(story, "visionAssetId") || undefined,
    visionUrl: idString(story, "visionAssetId")
      ? coverUrls.get(idString(story, "visionAssetId"))
      : undefined,
    tagSlugs: idsField(story, "tagIds")
      .map((id) => tagById.get(id))
      .filter((tag): tag is Doc => Boolean(tag))
      .map((tag) => stringField(tag, "slug")),
    warningSlugs: idsField(story, "warningTagIds")
      .map((id) => tagById.get(id))
      .filter((tag): tag is Doc => Boolean(tag))
      .map((tag) => stringField(tag, "slug")),
    counts: {
      draft: cmsChapters.filter((chapter) => chapter.status === "draft").length,
      scheduled: cmsChapters.filter((chapter) => chapter.status === "scheduled").length,
      published: cmsChapters.filter((chapter) => chapter.status === "published").length,
      hidden: cmsChapters.filter((chapter) => chapter.status === "hidden").length,
    },
    chapters: cmsChapters,
    updatedAt: isoField(story, "updatedAt"),
  };
}

async function publishChapter(
  ctx: MutationCtx,
  chapterId: GenericId<"chapters">,
  publishedAt: number,
) {
  const chapter = await getDoc(ctx, chapterId);
  if (!chapter) {
    throw new Error("CHAPTER_NOT_FOUND: chapter was not found.");
  }
  await cancelQueuedSchedules(ctx, chapterId, publishedAt);
  await ctx.db.patch(chapterId, {
    status: "published",
    scheduledFor: undefined,
    publishedAt,
    updatedAt: publishedAt,
  });
  const storyId = optionalId(chapter, "storyId") as GenericId<"stories"> | undefined;
  if (storyId) {
    const story = await getDoc(ctx, storyId);
    const publishPatch: Record<string, Value | undefined> = {
      latestPublishedAt: publishedAt,
      updatedAt: publishedAt,
    };
    if (story && stringField(story, "status") === "draft") {
      publishPatch.status =
        (story as Record<string, unknown>).oneShot === true ? "completed" : "ongoing";
      publishPatch.publishedAt = optionalNumberField(story, "publishedAt") ?? publishedAt;
    }
    await ctx.db.patch(storyId, publishPatch);
  }
}

async function rewriteChapterBlocks(
  ctx: MutationCtx,
  chapterId: GenericId<"chapters">,
  storyId: string,
  blocks: ChapterBlockDto[],
  now: number,
) {
  const current = (await ctx.db
    .query("chapterBlocks")
    .withIndex("by_chapter_order", (query) => query.eq("chapterId", chapterId))
    .collect()) as Doc[];
  for (const block of current) {
    await ctx.db.delete(block._id);
  }

  for (let index = 0; index < blocks.length; index += 1) {
    const block = blocks[index];
    await ctx.db.insert(
      "chapterBlocks",
      stripUndefined({
        chapterId,
        storyId: storyId as GenericId<"stories">,
        sortOrder: index + 1,
        kind: block.type === "sceneBreak" ? "sceneBreak" : block.type,
        spans: block.type === "sceneBreak" ? undefined : block.spans,
        text: block.type === "sceneBreak" ? undefined : block.text,
        redacted: block.type !== "sceneBreak" && block.redacted ? true : undefined,
        createdAt: now,
        updatedAt: now,
      }),
    );
  }
}

async function rewriteStoryTags(
  ctx: MutationCtx,
  storyId: GenericId<"stories">,
  tagIds: GenericId<"tags">[],
  warningTagIds: GenericId<"tags">[],
  now: number,
) {
  const current = ((await ctx.db
    .query("storyTags")
    .withIndex("by_story", (query) => query.eq("storyId", storyId as GenericId<"stories">))
    .collect()) as Doc[]).filter(
    (row) => idString(row, "storyId") === String(storyId),
  );
  for (const row of current) {
    await ctx.db.delete(row._id);
  }

  for (const tagId of tagIds) {
    const tag = await getDoc(ctx, tagId);
    await ctx.db.insert("storyTags", {
      storyId,
      tagId,
      tagKind: enumString(tag, "kind", "genre"),
      createdAt: now,
    });
  }
  for (const tagId of warningTagIds) {
    await ctx.db.insert("storyTags", {
      storyId,
      tagId,
      tagKind: "warning",
      createdAt: now,
    });
  }
}

async function cancelQueuedSchedules(
  ctx: MutationCtx,
  chapterId: GenericId<"chapters">,
  now: number,
) {
  const queued = (await collect(ctx, "scheduledPublishes")).filter(
    (schedule) =>
      idString(schedule, "chapterId") === String(chapterId) &&
      stringField(schedule, "status") === "queued",
  );
  for (const schedule of queued) {
    const scheduledFunctionId = optionalId(schedule, "scheduledFunctionId") as
      | GenericId<"_scheduled_functions">
      | undefined;
    if (scheduledFunctionId) {
      try {
        await ctx.scheduler.cancel(scheduledFunctionId);
      } catch {
        // Already running or completed; the status check still prevents double publish.
      }
    }
    await ctx.db.patch(schedule._id, { status: "canceled", updatedAt: now });
  }
}

async function requireAuthorUser(ctx: MutationCtx) {
  const identity = await requireAuthorIdentity(ctx);
  const now = Date.now();
  const existing = (await collect(ctx, "users")).find(
    (user) => stringField(user, "clerkUserId") === identity.subject,
  );
  const patch = {
    clerkUserId: identity.subject,
    email: cleanOptional(identity.email),
    name: cleanOptional(identity.name),
    imageUrl: cleanOptional(identity.pictureUrl),
    role: "author",
    updatedAt: now,
  };

  if (existing) {
    await ctx.db.patch(existing._id, patch);
    return { userId: existing._id as GenericId<"users">, identity };
  }

  const userId = await ctx.db.insert("users", stripUndefined({
    ...patch,
    createdAt: now,
  }));
  return { userId, identity };
}

async function requireAuthorIdentity(ctx: QueryCtx | MutationCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new Error("AUTH_REQUIRED: author sign-in is required.");
  }
  if (!isAllowedAuthor(identity)) {
    throw new Error("AUTHOR_REQUIRED: signed-in user is not the configured author.");
  }
  return identity;
}

function isAllowedAuthor(identity: UserIdentity) {
  const subjectAllowlist = envList(
    "ANGST_SLOP_AUTHOR_CLERK_USER_ID",
    "ANGST_SLOP_AUTHOR_CLERK_USER_IDS",
  );
  const emailAllowlist = envList(
    "ANGST_SLOP_AUTHOR_EMAIL",
    "ANGST_SLOP_AUTHOR_EMAILS",
  ).map((email) => email.toLowerCase());

  if (subjectAllowlist.length === 0 && emailAllowlist.length === 0) {
    return false;
  }

  const email = identity.email?.toLowerCase();
  return (
    subjectAllowlist.includes(identity.subject) ||
    (email ? emailAllowlist.includes(email) : false)
  );
}

function envList(...names: string[]) {
  return names.flatMap((name) =>
    (process.env[name] ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter(isConfiguredEnvValue),
  );
}

function isConfiguredEnvValue(value: string) {
  const lower = value.toLowerCase();
  return Boolean(
    value &&
      !lower.includes("replace_") &&
      !lower.includes("your-") &&
      !lower.includes("your_"),
  );
}

async function buildCoverUrls(ctx: QueryCtx, covers: Doc[]) {
  const entries = await Promise.all(
    covers.map(async (cover) => {
      const storageId = optionalId(cover, "storageId") as
        | GenericId<"_storage">
        | undefined;
      if (!storageId) {
        return undefined;
      }
      const url = await ctx.storage.getUrl(storageId);
      return url ? ([String(cover._id), url] as const) : undefined;
    }),
  );
  return new Map(entries.filter((entry): entry is [string, string] => Boolean(entry)));
}

async function deleteCoverAsset(
  ctx: MutationCtx,
  coverAssetId: GenericId<"coverAssets"> | undefined,
) {
  if (!coverAssetId) {
    return;
  }
  const cover = await getDoc(ctx, coverAssetId);
  const storageId = cover
    ? (optionalId(cover, "storageId") as GenericId<"_storage"> | undefined)
    : undefined;
  if (storageId) {
    await ctx.storage.delete(storageId);
  }
  if (cover) {
    await ctx.db.delete(cover._id);
  }
}

async function tagIdsForSlugs(
  ctx: MutationCtx,
  slugs: string[],
  requiredKind?: string,
) {
  const tags = await collect(ctx, "tags");
  return slugs.map((rawSlug) => {
    const slug = normalizeSlug(rawSlug);
    const tag = tags.find(
      (item) =>
        stringField(item, "slug") === slug &&
        (!requiredKind || stringField(item, "kind") === requiredKind),
    );
    if (!tag) {
      throw new Error(`TAG_NOT_FOUND: ${slug} was not found.`);
    }
    return tag._id as GenericId<"tags">;
  });
}

async function assertSlugAvailable(
  ctx: MutationCtx,
  table: string,
  slug: string,
  ownId?: GenericId<string>,
) {
  const conflict = (await collect(ctx, table)).find(
    (doc) => stringField(doc, "slug") === slug && String(doc._id) !== String(ownId ?? ""),
  );
  if (conflict) {
    throw new Error(`SLUG_CONFLICT: ${table} slug already exists.`);
  }
}

async function assertChapterSlugAvailable(
  ctx: MutationCtx,
  storyId: string,
  slug: string,
  ownId?: GenericId<string>,
) {
  const conflict = ((await ctx.db
    .query("chapters")
    .withIndex("by_story_slug", (query: any) =>
      query.eq("storyId", storyId as GenericId<"stories">).eq("slug", slug),
    )
    .collect()) as Doc[]).find(
    (chapter) =>
      idString(chapter, "storyId") === storyId &&
      stringField(chapter, "slug") === slug &&
      String(chapter._id) !== String(ownId ?? ""),
  );
  if (conflict) {
    throw new Error("SLUG_CONFLICT: chapter slug already exists in this story.");
  }
}

async function findBySlug(ctx: QueryCtx | MutationCtx, table: string, slug: string) {
  return (await collect(ctx, table)).find((doc) => stringField(doc, "slug") === slug);
}

async function findIdBySlug(
  ctx: QueryCtx | MutationCtx,
  table: string,
  slug: string,
) {
  return ((await findBySlug(ctx, table, slug))?._id as GenericId<string>) ?? undefined;
}

async function getDoc(ctx: QueryCtx | MutationCtx, id: GenericId<string>) {
  return (await ctx.db.get(id)) as Doc | null;
}

async function collect(ctx: QueryCtx | MutationCtx, table: string) {
  return (await ctx.db.query(table).collect()) as Doc[];
}

async function chaptersForStory(ctx: QueryCtx | MutationCtx, storyId: string) {
  return ((await ctx.db
    .query("chapters")
    .withIndex("by_story_order", (query) => query.eq("storyId", storyId as GenericId<"stories">))
    .collect()) as Doc[])
    .filter((chapter) => idString(chapter, "storyId") === storyId)
    .sort(bySortOrder);
}

function nextChapterSortOrder(chapters: Doc[]) {
  return (
    Math.max(0, ...chapters.map((chapter) => optionalNumberField(chapter, "sortOrder") ?? 0)) +
    1
  );
}

function blockFromDoc(doc: Doc): ChapterBlockDto {
  const kind = stringField(doc, "kind");
  if (kind === "sceneBreak") {
    return { type: "sceneBreak" };
  }
  if (kind === "blockquote") {
    return { type: "blockquote", text: blockText(doc), spans: blockSpans(doc), ...redactedFlag(doc) };
  }
  return { type: "paragraph", text: blockText(doc), spans: blockSpans(doc), ...redactedFlag(doc) };
}

function redactedFlag(doc: Doc): { redacted?: true } {
  return doc.redacted === true ? { redacted: true } : {};
}

function blockText(doc: Doc) {
  return blockSpans(doc)?.map((span) => span.text).join("") ?? stringField(doc, "text");
}

function blockSpans(doc: Doc): RichTextSpanDto[] | undefined {
  const spans = doc.spans;
  if (!Array.isArray(spans)) {
    return undefined;
  }
  const normalized: RichTextSpanDto[] = [];
  for (const span of spans) {
    if (!span || typeof span !== "object" || !("text" in span)) {
      continue;
    }
    const marksValue = "marks" in span ? span.marks : undefined;
    const marks = Array.isArray(marksValue)
      ? marksValue.filter(
          (mark): mark is "bold" | "italic" =>
            mark === "bold" || mark === "italic",
        )
      : undefined;
    normalized.push({
      text: String(span.text ?? ""),
      marks: marks && marks.length > 0 ? marks : undefined,
    });
  }
  return normalized.length > 0 ? normalized : undefined;
}

function groupBy(docs: Doc[], getKey: (doc: Doc) => string) {
  const grouped = new Map<string, Doc[]>();
  for (const doc of docs) {
    const key = getKey(doc);
    if (!grouped.has(key)) {
      grouped.set(key, []);
    }
    grouped.get(key)?.push(doc);
  }
  return grouped;
}

function bySortOrder(first: Doc, second: Doc) {
  return (
    (optionalNumberField(first, "sortOrder") ?? first._creationTime) -
    (optionalNumberField(second, "sortOrder") ?? second._creationTime)
  );
}

function isPublicStoryStatus(status: string) {
  return status === "ongoing" || status === "completed";
}

function chapterStatus(chapter: Doc) {
  return enumString(chapter, "status", "draft") as ContentStatus;
}

function normalizeSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function cleanOptional(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function requiredText(value: string, message: string) {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error(message);
  }
  return trimmed;
}

function requiredUrl(value: string) {
  const trimmed = requiredText(value, "URL_REQUIRED: social URL is required.");
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      throw new Error("INVALID_URL: use a full http or https URL.");
    }
    return url.toString();
  } catch {
    throw new Error("INVALID_URL: use a full http or https URL.");
  }
}

function socialDto(doc: Doc) {
  return {
    id: String(doc._id),
    platform: stringField(doc, "platform"),
    label: stringField(doc, "label"),
    url: stringField(doc, "url"),
    handle: optionalStringField(doc, "handle") ?? "",
    visible: doc.visible === true,
    sortOrder: optionalNumberField(doc, "sortOrder") ?? doc._creationTime,
    updatedAt: isoField(doc, "updatedAt"),
  };
}

function commentDto(
  doc: Doc,
  seriesById: Map<string, Doc>,
  storiesById: Map<string, Doc>,
  chaptersById: Map<string, Doc>,
) {
  const seriesId = idString(doc, "seriesId");
  const storyId = idString(doc, "storyId");
  const chapterId = idString(doc, "chapterId");
  const series = seriesId ? seriesById.get(seriesId) : undefined;
  const story = storiesById.get(storyId);
  const chapter = chapterId ? chaptersById.get(chapterId) : undefined;
  const rawTargetType = stringField(doc, "targetType");
  const targetType =
    rawTargetType === "series" || rawTargetType === "chapter"
      ? rawTargetType
      : "story";

  return {
    id: String(doc._id),
    targetType,
    seriesId: seriesId || undefined,
    seriesSlug: series ? stringField(series, "slug") : undefined,
    seriesTitle: series ? stringField(series, "title") : undefined,
    storyId: storyId || undefined,
    storySlug: story ? stringField(story, "slug") : undefined,
    storyTitle: story ? stringField(story, "title") : undefined,
    chapterId: chapterId || undefined,
    chapterSlug: chapter ? stringField(chapter, "slug") : undefined,
    chapterTitle: chapter ? stringField(chapter, "title") : undefined,
    body: stringField(doc, "body"),
    status: enumString(doc, "status", "visible"),
    reviewed: doc.reviewed === true,
    createdAt: isoField(doc, "createdAt"),
    updatedAt: isoField(doc, "updatedAt"),
    editedAt: isoOptional(doc, "editedAt"),
    hiddenAt: isoOptional(doc, "hiddenAt"),
    deletedAt: isoOptional(doc, "deletedAt"),
  };
}

async function patchExistingComment(
  ctx: MutationCtx,
  id: GenericId<"comments">,
  patch: Record<string, Value | undefined>,
) {
  const existing = await getDoc(ctx, id);
  if (!existing) {
    throw new Error("COMMENT_NOT_FOUND: comment was not found.");
  }
  await ctx.db.patch(id, stripUndefined(patch));
}

function stringField(doc: Doc | null | undefined, key: string) {
  const value = doc?.[key];
  return typeof value === "string" ? value : "";
}

function enumString<T extends string>(
  doc: Doc | null | undefined,
  key: string,
  fallback: T,
) {
  const value = doc?.[key];
  return typeof value === "string" ? value : fallback;
}

function optionalStringField(doc: Doc | null | undefined, key: string) {
  const value = doc?.[key];
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function optionalNumberField(doc: Doc | null | undefined, key: string) {
  const value = doc?.[key];
  return typeof value === "number" ? value : undefined;
}

function optionalId(doc: Doc | null | undefined, key: string) {
  const value = doc?.[key];
  return typeof value === "string" && value.length > 0
    ? (value as GenericId<string>)
    : undefined;
}

function idsField(doc: Doc, key: string) {
  const value = doc[key];
  return Array.isArray(value) ? value.map(String) : [];
}

function idString(doc: Doc, key: string) {
  const value = doc[key];
  return typeof value === "string" ? value : "";
}

function isoField(doc: Doc, key: string) {
  return isoOptional(doc, key) ?? new Date(doc._creationTime).toISOString();
}

function isoOptional(doc: Doc, key: string) {
  const value = doc[key];
  return typeof value === "number" ? new Date(value).toISOString() : undefined;
}

function stripUndefined(object: Record<string, unknown>) {
  const output: Record<string, Value> = {};
  for (const [key, value] of Object.entries(object)) {
    if (value !== undefined) {
      output[key] = value as Value;
    }
  }
  return output;
}

// Maintenance (run with `npx convex run cms:splitChaptersIntoStory` + deploy key).
// Moves chapters from one story into a (new or existing) story in the same series.
export const splitChaptersIntoStory = internalMutationGeneric({
  args: {
    fromSlug: v.string(),
    toSlug: v.string(),
    toTitle: v.string(),
    toSynopsis: v.string(),
    chapterSlugs: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const from = await findBySlug(ctx, "stories", normalizeSlug(args.fromSlug));
    if (!from) throw new Error("FROM_NOT_FOUND");
    let to = await findBySlug(ctx, "stories", normalizeSlug(args.toSlug));
    if (!to) {
      const { _id, _creationTime, ...rest } = from as Doc & Record<string, unknown>;
      void _id; void _creationTime;
      const newId = await ctx.db.insert("stories", stripUndefined({
        ...rest,
        title: args.toTitle,
        slug: normalizeSlug(args.toSlug),
        synopsis: args.toSynopsis,
        subtitle: undefined,
        featured: false,
        coverAssetId: undefined,
        visionAssetId: undefined,
        sortOrder: ((from as Record<string, unknown>).sortOrder as number | undefined ?? 0) + 1,
        createdAt: now,
        updatedAt: now,
      }) as never);
      const tagRows = (await ctx.db
        .query("storyTags")
        .withIndex("by_story", (q) => q.eq("storyId", from._id as GenericId<"stories">))
        .collect()) as Doc[];
      for (const row of tagRows) {
        const { _id: _r, _creationTime: _c, ...tag } = row as Doc & Record<string, unknown>;
        void _r; void _c;
        await ctx.db.insert("storyTags", { ...tag, storyId: newId, createdAt: now } as never);
      }
      to = (await ctx.db.get(newId)) as Doc;
    }
    const toId = to._id as GenericId<"stories">;
    const existing = await chaptersForStory(ctx, String(toId));
    let order = existing.length;
    const source = await chaptersForStory(ctx, String(from._id));
    const moved: string[] = [];
    for (const slug of args.chapterSlugs) {
      const chapter = source.find((c) => stringField(c, "slug") === slug);
      if (!chapter) throw new Error("CHAPTER_NOT_FOUND: " + slug);
      order += 1;
      await ctx.db.patch(chapter._id, { storyId: toId, sortOrder: order, updatedAt: now } as never);
      const blocks = (await ctx.db
        .query("chapterBlocks")
        .withIndex("by_chapter_order", (q) => q.eq("chapterId", chapter._id as GenericId<"chapters">))
        .collect()) as Doc[];
      for (const b of blocks) await ctx.db.patch(b._id, { storyId: toId } as never);
      const comments = (await ctx.db
        .query("comments")
        .withIndex("by_chapter_status_created", (q) => q.eq("chapterId", chapter._id as GenericId<"chapters">))
        .collect()) as Doc[];
      for (const cm of comments) await ctx.db.patch(cm._id, { storyId: toId } as never);
      moved.push(slug);
    }
    const left = (await chaptersForStory(ctx, String(from._id))).sort(bySortOrder);
    for (let i = 0; i < left.length; i += 1) await ctx.db.patch(left[i]._id, { sortOrder: i + 1 } as never);
    return { to: String(toId), moved: moved.length, remaining: left.length };
  },
});

// Deleting: chapters one at a time (a whole story can exceed one transaction's
// read limit), then the empty story; series only unlink their stories.
export const deleteChapter = mutationGeneric({
  args: { chapterId: v.id("chapters") },
  handler: async (ctx, args) => {
    await requireAuthorUser(ctx);
    const chapter = (await ctx.db.get(args.chapterId)) as Doc | null;
    if (!chapter) return { ok: true as const };
    const storyId = idString(chapter, "storyId");
    const blocks = (await ctx.db
      .query("chapterBlocks")
      .withIndex("by_chapter_order", (q) => q.eq("chapterId", args.chapterId))
      .collect()) as Doc[];
    for (const block of blocks) await ctx.db.delete(block._id);
    const queued = (await ctx.db
      .query("scheduledPublishes")
      .withIndex("by_chapter", (q) => q.eq("chapterId", args.chapterId))
      .collect()) as Doc[];
    for (const row of queued) await ctx.db.delete(row._id);
    const comments = (await ctx.db
      .query("comments")
      .withIndex("by_chapter_status_created", (q) => q.eq("chapterId", args.chapterId))
      .collect()) as Doc[];
    for (const comment of comments) await ctx.db.delete(comment._id);
    await ctx.db.delete(args.chapterId);
    const left = (await chaptersForStory(ctx, storyId)).sort(bySortOrder);
    for (let i = 0; i < left.length; i += 1) {
      if ((left[i] as Record<string, unknown>).sortOrder !== i + 1) {
        await ctx.db.patch(left[i]._id, { sortOrder: i + 1 } as never);
      }
    }
    return { ok: true as const };
  },
});

export const deleteStory = mutationGeneric({
  args: { storyId: v.id("stories") },
  handler: async (ctx, args) => {
    await requireAuthorUser(ctx);
    const story = (await ctx.db.get(args.storyId)) as Doc | null;
    if (!story) return { ok: true as const };
    const chapters = await chaptersForStory(ctx, String(args.storyId));
    if (chapters.length > 0) {
      throw new Error("STORY_NOT_EMPTY: delete its chapters first.");
    }
    const tags = (await ctx.db
      .query("storyTags")
      .withIndex("by_story", (q) => q.eq("storyId", args.storyId))
      .collect()) as Doc[];
    for (const row of tags) await ctx.db.delete(row._id);
    const comments = (await ctx.db
      .query("comments")
      .withIndex("by_story_status_created", (q) => q.eq("storyId", args.storyId))
      .collect()) as Doc[];
    for (const comment of comments) await ctx.db.delete(comment._id);
    await ctx.db.delete(args.storyId);
    return { ok: true as const };
  },
});

export const deleteSeries = mutationGeneric({
  args: { seriesId: v.id("series") },
  handler: async (ctx, args) => {
    await requireAuthorUser(ctx);
    const series = (await ctx.db.get(args.seriesId)) as Doc | null;
    if (!series) return { ok: true as const };
    const stories = (await ctx.db
      .query("stories")
      .withIndex("by_series", (q) => q.eq("seriesId", args.seriesId))
      .collect()) as Doc[];
    for (const story of stories) await ctx.db.patch(story._id, { seriesId: undefined } as never);
    const comments = (await ctx.db
      .query("comments")
      .withIndex("by_series_status_created", (q) => q.eq("seriesId", args.seriesId))
      .collect()) as Doc[];
    for (const comment of comments) await ctx.db.delete(comment._id);
    await ctx.db.delete(args.seriesId);
    return { ok: true as const, unlinked: stories.length };
  },
});

// Maintenance: bulk publish (run via admin key). Same path as publishChapterNow.
export const adminPublishChapters = internalMutationGeneric({
  args: { chapterIds: v.array(v.id("chapters")), startAt: v.number() },
  handler: async (ctx, args) => {
    let n = 0;
    for (const chapterId of args.chapterIds) {
      const chapter = await getDoc(ctx, chapterId);
      if (!chapter || chapterStatus(chapter) === "published") continue;
      await publishChapter(ctx, chapterId, args.startAt + n);
      n += 1;
    }
    return { published: n };
  },
});

export const adminSetStatus = internalMutationGeneric({
  args: {
    table: v.union(v.literal("stories"), v.literal("series")),
    id: v.string(),
    status: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id as GenericId<"stories">, { status: args.status, updatedAt: Date.now() } as never);
    return { ok: true };
  },
});

export const adminUpsertStory = internalMutationGeneric({
  args: {
    id: v.optional(v.id("stories")),
    title: v.string(),
    slug: v.string(),
    subtitle: v.optional(v.string()),
    synopsis: v.string(),
    authorNote: v.optional(v.string()),
    status: v.union(
      v.literal("draft"),
      v.literal("ongoing"),
      v.literal("completed"),
      v.literal("hidden"),
      v.literal("archived"),
    ),
    seriesSlug: v.optional(v.string()),
    featured: v.boolean(),
    oneShot: v.optional(v.boolean()),
    tagSlugs: v.array(v.string()),
    warningSlugs: v.array(v.string()),
    coverAssetId: v.optional(v.id("coverAssets")),
    removeCover: v.optional(v.boolean()),
    visionAssetId: v.optional(v.id("coverAssets")),
    removeVision: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await adminAuthorId(ctx);
    const now = Date.now();
    const slug = normalizeSlug(args.slug);
    if (!slug) {
      throw new Error("SLUG_REQUIRED: story slug is required.");
    }
    const title = requiredText(args.title, "TITLE_REQUIRED: story title is required.");
    const synopsis = requiredText(
      args.synopsis,
      "SYNOPSIS_REQUIRED: story synopsis is required.",
    );
    await assertSlugAvailable(ctx, "stories", slug, args.id);

    const seriesId = args.seriesSlug
      ? await findIdBySlug(ctx, "series", normalizeSlug(args.seriesSlug))
      : undefined;
    if (args.seriesSlug && !seriesId) {
      throw new Error("SERIES_NOT_FOUND: selected series was not found.");
    }

    const tagIds = await tagIdsForSlugs(ctx, args.tagSlugs);
    const warningTagIds = await tagIdsForSlugs(ctx, args.warningSlugs, "warning");
    const existing = args.id ? await getDoc(ctx, args.id) : null;
    const coverAssetId = args.removeCover
      ? undefined
      : args.coverAssetId ?? optionalId(existing, "coverAssetId");
    const visionAssetId = args.removeVision
      ? undefined
      : args.visionAssetId ?? optionalId(existing, "visionAssetId");

    const patch = {
      authorId: userId,
      seriesId,
      coverAssetId,
      visionAssetId,
      title,
      slug,
      subtitle: cleanOptional(args.subtitle),
      synopsis,
      authorNote: cleanOptional(args.authorNote),
      status: args.status,
      featured: args.featured,
      oneShot: args.oneShot ?? (existing as Record<string, unknown> | null)?.oneShot === true,
      tagIds,
      warningTagIds,
      updatedAt: now,
    };

    let storyId = args.id;
    if (storyId) {
      await ctx.db.patch(storyId, patch);
      if (args.removeCover && existing) {
        await deleteCoverAsset(
          ctx,
          optionalId(existing, "coverAssetId") as GenericId<"coverAssets"> | undefined,
        );
      }
      if (args.removeVision && existing) {
        await deleteCoverAsset(
          ctx,
          optionalId(existing, "visionAssetId") as GenericId<"coverAssets"> | undefined,
        );
      }
    } else {
      storyId = await ctx.db.insert("stories", stripUndefined({
        ...patch,
        sortOrder: now,
        publishedAt: isPublicStoryStatus(args.status) ? now : undefined,
        latestPublishedAt: undefined,
        createdAt: now,
      }));
    }

    await rewriteStoryTags(ctx, storyId, tagIds, warningTagIds, now);
    return { id: storyId, slug };
  },
});

export const adminUpsertChapterDraft = internalMutationGeneric({
  args: {
    id: v.optional(v.id("chapters")),
    storySlug: v.string(),
    title: v.string(),
    slug: v.string(),
    summary: v.optional(v.string()),
    songUrl: v.optional(v.string()),
    songLabel: v.optional(v.string()),
    photoAssetIds: v.optional(v.array(v.id("coverAssets"))),
    blocks: v.array(chapterBlockArg),
    wordCount: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await adminAuthorId(ctx);
    const now = Date.now();
    const story = await findBySlug(ctx, "stories", normalizeSlug(args.storySlug));
    if (!story) {
      throw new Error("STORY_NOT_FOUND: story was not found.");
    }

    const slug = normalizeSlug(args.slug);
    if (!slug) {
      throw new Error("SLUG_REQUIRED: chapter slug is required.");
    }
    const title = requiredText(
      args.title,
      "TITLE_REQUIRED: chapter title is required.",
    );
    await assertChapterSlugAvailable(ctx, String(story._id), slug, args.id);

    const existing = args.id ? await getDoc(ctx, args.id) : null;
    if (existing && idString(existing, "storyId") !== String(story._id)) {
      throw new Error("CHAPTER_STORY_MISMATCH: chapter does not belong to this story.");
    }
    const sortOrder =
      optionalNumberField(existing, "sortOrder") ??
      nextChapterSortOrder(await chaptersForStory(ctx, String(story._id)));

    const patch = {
      storyId: story._id as GenericId<"stories">,
      authorId: userId,
      title,
      slug,
      summary: cleanOptional(args.summary),
      songUrl: cleanOptional(args.songUrl),
      songLabel: cleanOptional(args.songLabel),
      photoAssetIds: chapterPhotos(args.photoAssetIds, existing),
      status: enumString(existing, "status", "draft"),
      sortOrder,
      wordCount: args.wordCount,
      updatedAt: now,
    };

    let chapterId = args.id;
    if (chapterId) {
      await ctx.db.patch(chapterId, patch);
    } else {
      chapterId = await ctx.db.insert("chapters", stripUndefined({
        ...patch,
        createdAt: now,
      }));
    }

    await rewriteChapterBlocks(ctx, chapterId, String(story._id), args.blocks, now);
    return { id: chapterId, slug };
  },
});

async function adminAuthorId(ctx: MutationCtx) {
  const author = (await ctx.db
    .query("users")
    .withIndex("by_role", (q) => q.eq("role", "author"))
    .first()) as Doc | null;
  if (!author) throw new Error("NO_AUTHOR_USER");
  return author._id as GenericId<"users">;
}

export const upsertBulletinPost = mutationGeneric({
  args: {
    id: v.optional(v.id("bulletinPosts")),
    title: v.optional(v.string()),
    body: v.string(),
    pinned: v.boolean(),
    visible: v.boolean(),
  },
  handler: async (ctx, args) => {
    const { userId } = await requireAuthorUser(ctx);
    const now = Date.now();
    const body = requiredText(args.body, "BODY_REQUIRED: write something first.");
    if (args.pinned) {
      const pinned = (await collect(ctx, "bulletinPosts")).filter(
        (doc) => doc.pinned === true && String(doc._id) !== String(args.id ?? ""),
      );
      for (const doc of pinned) await ctx.db.patch(doc._id, { pinned: false } as never);
    }
    const patch = {
      authorId: userId,
      title: cleanOptional(args.title),
      body,
      pinned: args.pinned,
      visible: args.visible,
      updatedAt: now,
    };
    if (args.id) {
      await ctx.db.patch(args.id, patch as never);
      return { id: args.id };
    }
    const id = await ctx.db.insert("bulletinPosts", stripUndefined({ ...patch, createdAt: now }) as never);
    return { id };
  },
});

export const deleteBulletinPost = mutationGeneric({
  args: { id: v.id("bulletinPosts") },
  handler: async (ctx, args) => {
    await requireAuthorUser(ctx);
    await ctx.db.delete(args.id);
    return { ok: true as const };
  },
});

export const getStats = queryGeneric({
  args: { fromDay: v.string() },
  handler: async (ctx, args) => {
    await requireAuthorIdentity(ctx);
    const rows = (await ctx.db
      .query("statDaily")
      .withIndex("by_day_key", (q) => q.gte("day", args.fromDay))
      .collect()) as Doc[];
    return rows.map((row) => ({ day: row.day as string, key: row.key as string, count: row.count as number }));
  },
});

/** Up to 6 photos per chapter. Undefined = keep what's there; [] = remove all. */
function chapterPhotos(next: GenericId<"coverAssets">[] | undefined, existing: Doc | null) {
  if (next === undefined) {
    return (existing as Record<string, unknown> | null)?.photoAssetIds as
      | GenericId<"coverAssets">[]
      | undefined;
  }
  if (next.length > 6) throw new Error("TOO_MANY_PHOTOS: a chapter can have up to 6 photos.");
  return next.length ? next : undefined;
}

// ---- Internal maintenance (deploy key only): bulk uploads from the vault. ----
export const adminUploadUrl = internalMutationGeneric({
  args: {},
  handler: async (ctx) => ctx.storage.generateUploadUrl(),
});

export const adminRegisterAsset = internalMutationGeneric({
  args: { storageId: v.id("_storage"), fileName: v.optional(v.string()), contentType: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const userId = await adminAuthorId(ctx);
    const now = Date.now();
    const id = await ctx.db.insert("coverAssets", stripUndefined({
      storageId: args.storageId,
      uploadedBy: userId,
      fileName: args.fileName,
      contentType: args.contentType,
      altText: args.fileName,
      createdAt: now,
      updatedAt: now,
    }));
    return { id: String(id) };
  },
});

export const adminUpsertSeries = internalMutationGeneric({
  args: { title: v.string(), slug: v.string(), summary: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const userId = await adminAuthorId(ctx);
    const now = Date.now();
    const existing = await findBySlug(ctx, "series", normalizeSlug(args.slug));
    if (existing) {
      await ctx.db.patch(existing._id, { title: args.title, description: args.summary, updatedAt: now } as never);
      return { id: String(existing._id) };
    }
    const id = await ctx.db.insert("series", stripUndefined({
      authorId: userId,
      title: args.title,
      slug: normalizeSlug(args.slug),
      description: args.summary,
      status: "draft",
      createdAt: now,
      updatedAt: now,
    }) as never);
    return { id: String(id) };
  },
});

export const adminSetStorySeries = internalMutationGeneric({
  args: { storySlug: v.string(), seriesSlug: v.string() },
  handler: async (ctx, args) => {
    const story = await findBySlug(ctx, "stories", normalizeSlug(args.storySlug));
    const series = await findBySlug(ctx, "series", normalizeSlug(args.seriesSlug));
    if (!story || !series) throw new Error("NOT_FOUND");
    await ctx.db.patch(story._id, { seriesId: series._id, updatedAt: Date.now() } as never);
    return { ok: true };
  },
});

/** Deploy key only: clear the anonymous reading counters (batched). */
export const adminResetStats = internalMutationGeneric({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("statDaily").take(1000);
    for (const row of rows) await ctx.db.delete(row._id);
    return { deleted: rows.length };
  },
});

/** Deploy key only: mark a story as a one-shot (or not) without touching anything else. */
export const adminSetOneShot = internalMutationGeneric({
  args: { storySlug: v.string(), oneShot: v.boolean() },
  handler: async (ctx, args) => {
    const story = await findBySlug(ctx, "stories", normalizeSlug(args.storySlug));
    if (!story) throw new Error("STORY_NOT_FOUND: story was not found.");
    await ctx.db.patch(story._id, { oneShot: args.oneShot } as never);
    return { ok: true };
  },
});
