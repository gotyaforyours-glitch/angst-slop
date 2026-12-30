import { mutationGeneric, queryGeneric } from "convex/server";
import type {
  GenericDataModel,
  GenericMutationCtx,
  GenericQueryCtx,
} from "convex/server";
import { v, type GenericId } from "convex/values";
import {
  COMMENT_REJECT_BLOCK_MS,
  COMMENT_REJECT_BLOCK_THRESHOLD,
  COMMENT_REJECT_WINDOW_MS,
  COMMENT_SOURCE_COOLDOWN_MS,
  COMMENT_TARGET_COOLDOWN_MS,
  commentValidationMessage,
  validateCommentSubmission,
} from "../src/lib/comments";
import { readableStoryStatus } from "../src/lib/public-story-policy";

type QueryCtx = GenericQueryCtx<GenericDataModel>;
type MutationCtx = GenericMutationCtx<GenericDataModel>;
type PublicCtx = QueryCtx | MutationCtx;
type Doc = Record<string, unknown> & {
  _id: GenericId<string>;
  _creationTime: number;
};

const commentSubmissionArgs = {
  body: v.string(),
  sourceHash: v.optional(v.string()),
  renderedAt: v.optional(v.number()),
  honeypot: v.optional(v.string()),
};

type TagDto = {
  slug: string;
  label: string;
  kind: "genre" | "trope" | "warning";
  note?: string;
};

type SeriesDto = {
  slug: string;
  title: string;
  summary: string;
  authorNote?: string;
  position: number;
};

type ChapterBlockDto =
  | { type: "paragraph"; text: string; spans?: RichTextSpanDto[]; redacted?: true }
  | { type: "blockquote"; text: string; spans?: RichTextSpanDto[]; redacted?: true }
  | { type: "sceneBreak" };

type RichTextSpanDto = {
  text: string;
  marks?: ("bold" | "italic")[];
};

type ChapterDto = {
  slug: string;
  title: string;
  position: number;
  status: "published";
  publishedAt?: string;
  wordCount?: number;
  songUrl?: string;
  songLabel?: string;
  photoUrls?: string[];
  blocks: ChapterBlockDto[];
};

type StoryDto = {
  slug: string;
  title: string;
  synopsis: string;
  authorNote?: string;
  status: "ongoing" | "completed";
  seriesSlug?: string;
  series?: SeriesDto;
  featured: boolean;
  oneShot?: boolean;
  coverUrl?: string;
  visionUrl?: string;
  tagSlugs: string[];
  warningSlugs: string[];
  tags: TagDto[];
  warnings: TagDto[];
  updatedAt: string;
  chapters: ChapterDto[];
};

type ArchiveDto = {
  source: "convex";
  tags: TagDto[];
  series: SeriesDto[];
  stories: StoryDto[];
  socialAccounts: SocialAccountDto[];
  bulletin: BulletinPostDto[];
};

type BulletinPostDto = {
  id: string;
  title?: string;
  body: string;
  pinned: boolean;
  createdAt: string;
};

type SocialAccountDto = {
  platform: string;
  label: string;
  url: string;
  handle?: string;
};

type PublicCommentDto = {
  id: string;
  body: string;
  createdAt: string;
  editedAt?: string;
};

export const getArchive = queryGeneric({
  handler: async (ctx) => {
    const { archive } = await buildArchive(ctx);
    return archive;
  },
});

export const getReader = queryGeneric({
  args: {
    storySlug: v.string(),
    chapterSlug: v.string(),
  },
  handler: async (ctx, args) => {
    const { archive, storyDocsBySlug, chapterDocsByStorySlug } =
      await buildArchive(ctx);
    const story = archive.stories.find((item) => item.slug === args.storySlug);
    const storyDoc = storyDocsBySlug.get(args.storySlug);
    if (!story || !storyDoc) {
      return null;
    }

    const chapterDocs = chapterDocsByStorySlug.get(args.storySlug) ?? [];
    const chapterDoc = chapterDocs.find(
      (doc) => stringField(doc, "slug") === args.chapterSlug,
    );
    if (!chapterDoc) {
      return null;
    }

    const blockDocs = (await ctx.db
      .query("chapterBlocks")
      .withIndex("by_chapter_order", (query) =>
        query.eq("chapterId", chapterDoc._id as GenericId<"chapters">),
      )
      .collect()) as Doc[];
    const blocks = blockDocs
      .sort(bySortOrder)
      .map(blockFromDoc)
      .filter((block): block is ChapterBlockDto => Boolean(block));

    const photoIds = ((chapterDoc as Record<string, unknown>).photoAssetIds as string[] | undefined) ?? [];
    const photoUrls = (
      await Promise.all(
        photoIds.map(async (id) => {
          const asset = (await ctx.db.get(id as GenericId<"coverAssets">)) as Doc | null;
          const storageId = asset ? optionalStringField(asset, "storageId") : undefined;
          return storageId ? await ctx.storage.getUrl(storageId as GenericId<"_storage">) : null;
        }),
      )
    ).filter((url): url is string => Boolean(url));
    const chapters = story.chapters.map((chapter) =>
      chapter.slug === args.chapterSlug ? { ...chapter, blocks, photoUrls } : chapter,
    );
    const chapter = chapters.find((item) => item.slug === args.chapterSlug);
    if (!chapter) {
      return null;
    }

    const index = chapters.findIndex((item) => item.slug === args.chapterSlug);
    const comments = await visibleChapterComments(
      ctx,
      chapterDoc._id as GenericId<"chapters">,
    );

    return {
      story: { ...story, chapters },
      chapter,
      chapters,
      previous: index > 0 ? chapters[index - 1] : undefined,
      next:
        index >= 0 && index < chapters.length - 1
          ? chapters[index + 1]
          : undefined,
      comments,
    };
  },
});

export const getStoryComments = queryGeneric({
  args: {
    storySlug: v.string(),
  },
  handler: async (ctx, args) => {
    const story = await getPublicStoryDoc(ctx, normalizeSlug(args.storySlug));
    if (!story) {
      return [];
    }

    const comments = (await ctx.db
      .query("comments")
      .withIndex("by_story_status_created", (query) =>
        query.eq("storyId", story._id as GenericId<"stories">),
      )
      .collect()) as Doc[];

    return comments
      .filter(
        (comment) =>
          stringField(comment, "status") === "visible" &&
          stringField(comment, "targetType") === "story",
      )
      .sort(byCreatedDesc)
      .map(commentFromDoc);
  },
});

export const getSeriesComments = queryGeneric({
  args: {
    seriesSlug: v.string(),
  },
  handler: async (ctx, args) => {
    const series = await getPublicSeriesDoc(ctx, normalizeSlug(args.seriesSlug));
    if (!series) {
      return [];
    }

    const comments = (await ctx.db
      .query("comments")
      .withIndex("by_series_status_created", (query) =>
        query.eq("seriesId", series._id as GenericId<"series">),
      )
      .collect()) as Doc[];

    return comments
      .filter(
        (comment) =>
          stringField(comment, "status") === "visible" &&
          stringField(comment, "targetType") === "series",
      )
      .sort(byCreatedDesc)
      .map(commentFromDoc);
  },
});

export const submitSeriesComment = mutationGeneric({
  args: {
    seriesSlug: v.string(),
    ...commentSubmissionArgs,
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const sourceHash = normalizeSourceHash(args.sourceHash);
    await assertCommentSourceOpen(ctx, sourceHash, now);
    const validation = await validatePublicCommentSubmission(ctx, sourceHash, now, {
      body: args.body,
      honeypot: args.honeypot,
      renderedAt: args.renderedAt,
    });

    const series = await getPublicSeriesDoc(ctx, normalizeSlug(args.seriesSlug));
    if (!series) {
      return await rejectComment(
        ctx,
        sourceHash,
        now,
        "COMMENT_TARGET_NOT_FOUND",
        "series was not found.",
      );
    }

    await assertCommentTargetGuards(
      ctx,
      sourceHash,
      now,
      {
        seriesId: series._id as GenericId<"series">,
        targetType: "series",
      },
      validation.body,
    );

    const id = await ctx.db.insert("comments", {
      seriesId: series._id as GenericId<"series">,
      targetType: "series",
      body: validation.body,
      sourceHash,
      status: "visible",
      reviewed: false,
      createdAt: now,
      updatedAt: now,
    });

    return {
      id: String(id),
      createdAt: new Date(now).toISOString(),
    };
  },
});

export const submitStoryComment = mutationGeneric({
  args: {
    storySlug: v.string(),
    ...commentSubmissionArgs,
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const sourceHash = normalizeSourceHash(args.sourceHash);
    await assertCommentSourceOpen(ctx, sourceHash, now);
    const validation = await validatePublicCommentSubmission(ctx, sourceHash, now, {
      body: args.body,
      honeypot: args.honeypot,
      renderedAt: args.renderedAt,
    });

    const story = await getPublicStoryDoc(ctx, normalizeSlug(args.storySlug));
    if (!story) {
      return await rejectComment(
        ctx,
        sourceHash,
        now,
        "COMMENT_TARGET_NOT_FOUND",
        "story was not found.",
      );
    }

    await assertCommentTargetGuards(
      ctx,
      sourceHash,
      now,
      {
        storyId: story._id as GenericId<"stories">,
        targetType: "story",
      },
      validation.body,
    );

    const id = await ctx.db.insert("comments", {
      storyId: story._id as GenericId<"stories">,
      targetType: "story",
      body: validation.body,
      sourceHash,
      status: "visible",
      reviewed: false,
      createdAt: now,
      updatedAt: now,
    });

    return {
      id: String(id),
      createdAt: new Date(now).toISOString(),
    };
  },
});

export const submitChapterComment = mutationGeneric({
  args: {
    storySlug: v.string(),
    chapterSlug: v.string(),
    ...commentSubmissionArgs,
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const sourceHash = normalizeSourceHash(args.sourceHash);
    await assertCommentSourceOpen(ctx, sourceHash, now);
    const validation = await validatePublicCommentSubmission(ctx, sourceHash, now, {
      body: args.body,
      honeypot: args.honeypot,
      renderedAt: args.renderedAt,
    });

    const target = await getPublicChapterDocs(
      ctx,
      normalizeSlug(args.storySlug),
      normalizeSlug(args.chapterSlug),
    );
    if (!target) {
      return await rejectComment(
        ctx,
        sourceHash,
        now,
        "COMMENT_TARGET_NOT_FOUND",
        "chapter was not found.",
      );
    }

    await assertCommentTargetGuards(
      ctx,
      sourceHash,
      now,
      {
        storyId: target.story._id as GenericId<"stories">,
        chapterId: target.chapter._id as GenericId<"chapters">,
        targetType: "chapter",
      },
      validation.body,
    );

    const id = await ctx.db.insert("comments", {
      storyId: target.story._id as GenericId<"stories">,
      chapterId: target.chapter._id as GenericId<"chapters">,
      targetType: "chapter",
      body: validation.body,
      sourceHash,
      status: "visible",
      reviewed: false,
      createdAt: now,
      updatedAt: now,
    });

    return {
      id: String(id),
      createdAt: new Date(now).toISOString(),
    };
  },
});

export const reportRejectedCommentAttempt = mutationGeneric({
  args: {
    sourceHash: v.optional(v.string()),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    await recordRejectedComment(ctx, normalizeSourceHash(args.sourceHash), now);
    return { ok: true };
  },
});

type CommentTargetRef =
  | {
      seriesId: GenericId<"series">;
      targetType: "series";
    }
  | {
      storyId: GenericId<"stories">;
      targetType: "story";
    }
  | {
      storyId: GenericId<"stories">;
      chapterId: GenericId<"chapters">;
      targetType: "chapter";
    };

const SOURCE_HASH_PATTERN = /^sha256:[a-f0-9]{64}$/;
const UNKNOWN_SOURCE_HASH =
  "sha256:0000000000000000000000000000000000000000000000000000000000000000";

function normalizeSourceHash(value: string | undefined) {
  return value && SOURCE_HASH_PATTERN.test(value) ? value : UNKNOWN_SOURCE_HASH;
}

async function validatePublicCommentSubmission(
  ctx: MutationCtx,
  sourceHash: string,
  now: number,
  input: { body: string; honeypot?: string; renderedAt?: number },
): Promise<{ ok: true; body: string }> {
  const validation = validateCommentSubmission({
    ...input,
    renderedAt: input.renderedAt ?? now,
    submittedAt: now,
  });
  if (validation.ok) {
    return validation;
  }
  return await rejectComment(
    ctx,
    sourceHash,
    now,
    commentErrorCode(validation.code),
    validation.message,
  );
}

async function assertCommentSourceOpen(
  ctx: MutationCtx,
  sourceHash: string,
  now: number,
) {
  const existing = await commentSourceAttempt(ctx, sourceHash);
  const blockedUntil = optionalNumberField(existing, "blockedUntil");
  if (blockedUntil && blockedUntil > now) {
    throw new Error(
      `COMMENT_SOURCE_BLOCKED: ${commentValidationMessage("blocked")}`,
    );
  }
}

async function assertCommentTargetGuards(
  ctx: MutationCtx,
  sourceHash: string,
  now: number,
  target: CommentTargetRef,
  body: string,
) {
  const [targetComments, sourceComments] = await Promise.all([
    commentsForTarget(ctx, target),
    commentsForSource(ctx, sourceHash),
  ]);
  const duplicate = targetComments.some(
    (comment) =>
      stringField(comment, "body") === body &&
      stringField(comment, "status") !== "deleted",
  );
  if (duplicate) {
    await rejectComment(
      ctx,
      sourceHash,
      now,
      "COMMENT_DUPLICATE",
      commentValidationMessage("duplicate"),
    );
  }
  const recentSourceComment = sourceComments.some(
    (comment) =>
      (optionalNumberField(comment, "createdAt") ?? 0) >=
        now - COMMENT_SOURCE_COOLDOWN_MS &&
      stringField(comment, "status") !== "deleted",
  );
  if (recentSourceComment) {
    await rejectComment(
      ctx,
      sourceHash,
      now,
      "COMMENT_SOURCE_COOLDOWN",
      commentValidationMessage("source_cooldown"),
    );
  }
  const recentTargetComment = targetComments.some(
    (comment) =>
      stringField(comment, "sourceHash") === sourceHash &&
      (optionalNumberField(comment, "createdAt") ?? 0) >=
        now - COMMENT_TARGET_COOLDOWN_MS &&
      stringField(comment, "status") !== "deleted",
  );
  if (recentTargetComment) {
    await rejectComment(
      ctx,
      sourceHash,
      now,
      "COMMENT_TARGET_COOLDOWN",
      commentValidationMessage("target_cooldown"),
    );
  }
}

async function rejectComment(
  ctx: MutationCtx,
  sourceHash: string,
  now: number,
  code: string,
  message: string,
): Promise<never> {
  await recordRejectedComment(ctx, sourceHash, now);
  throw new Error(`${code}: ${message}`);
}

async function recordRejectedComment(
  ctx: MutationCtx,
  sourceHash: string,
  now: number,
) {
  const existing = await commentSourceAttempt(ctx, sourceHash);
  const lastRejectedAt = optionalNumberField(existing, "lastRejectedAt");
  const previousCount =
    lastRejectedAt && now - lastRejectedAt <= COMMENT_REJECT_WINDOW_MS
      ? (optionalNumberField(existing, "rejectedCount") ?? 0)
      : 0;
  const rejectedCount = previousCount + 1;
  const blockedUntil =
    rejectedCount >= COMMENT_REJECT_BLOCK_THRESHOLD
      ? now + COMMENT_REJECT_BLOCK_MS
      : optionalNumberField(existing, "blockedUntil");

  if (existing) {
    await ctx.db.patch(existing._id, {
      rejectedCount,
      lastRejectedAt: now,
      updatedAt: now,
      ...(blockedUntil ? { blockedUntil } : {}),
    });
    return;
  }

  await ctx.db.insert("commentSourceAttempts", {
    sourceHash,
    rejectedCount,
    lastRejectedAt: now,
    ...(blockedUntil ? { blockedUntil } : {}),
    createdAt: now,
    updatedAt: now,
  });
}

async function commentSourceAttempt(ctx: MutationCtx, sourceHash: string) {
  const attempts = (await ctx.db
    .query("commentSourceAttempts")
    .withIndex("by_source", (query) => query.eq("sourceHash", sourceHash))
    .collect()) as Doc[];
  return attempts[0] ?? null;
}

async function commentsForSource(ctx: MutationCtx, sourceHash: string) {
  return (await ctx.db
    .query("comments")
    .withIndex("by_source_created", (query) => query.eq("sourceHash", sourceHash))
    .collect()) as Doc[];
}

async function commentsForTarget(ctx: MutationCtx, target: CommentTargetRef) {
  if (target.targetType === "chapter") {
    const comments = (await ctx.db
      .query("comments")
      .withIndex("by_chapter_status_created", (query) =>
        query.eq("chapterId", target.chapterId),
      )
      .collect()) as Doc[];
    return comments.filter(
      (comment) => stringField(comment, "targetType") === "chapter",
    );
  }

  if (target.targetType === "series") {
    const comments = (await ctx.db
      .query("comments")
      .withIndex("by_series_status_created", (query) =>
        query.eq("seriesId", target.seriesId),
      )
      .collect()) as Doc[];
    return comments.filter(
      (comment) => stringField(comment, "targetType") === "series",
    );
  }

  const comments = (await ctx.db
    .query("comments")
    .withIndex("by_story_status_created", (query) =>
      query.eq("storyId", target.storyId),
    )
    .collect()) as Doc[];
  return comments.filter((comment) => stringField(comment, "targetType") === "story");
}

async function buildArchive(ctx: QueryCtx) {
  const [tagDocs, seriesDocs, storyDocs, chapterDocs, socialDocs] = await Promise.all([
    ctx.db.query("tags").collect() as Promise<Doc[]>,
    ctx.db.query("series").collect() as Promise<Doc[]>,
    ctx.db.query("stories").collect() as Promise<Doc[]>,
    ctx.db.query("chapters").collect() as Promise<Doc[]>,
    ctx.db
      .query("socialAccounts")
      .withIndex("by_visible_order", (query) => query.eq("visible", true))
      .collect() as Promise<Doc[]>,
  ]);
  const bulletinDocs = (await ctx.db
    .query("bulletinPosts")
    .withIndex("by_visible_created", (query) => query.eq("visible", true))
    .collect()) as Doc[];

  const tagEntries = tagDocs.map((doc) => [String(doc._id), tagFromDoc(doc)] as const);
  const tagsById = new Map(tagEntries);
  const tags = tagEntries
    .map(([, tag]) => tag)
    .sort((first, second) => first.label.localeCompare(second.label));

  const series = seriesDocs
    .filter((doc) => stringField(doc, "status") === "published")
    .map(seriesFromDoc)
    .sort((first, second) => first.position - second.position);
  const seriesById = new Map(
    seriesDocs
      .filter((doc) => stringField(doc, "status") === "published")
      .map((doc) => [String(doc._id), seriesFromDoc(doc)]),
  );

  const publishedChapterDocs = chapterDocs
    .filter((doc) => stringField(doc, "status") === "published")
    .sort(bySortOrder);

  const publicStoryDocs = storyDocs
    .filter((doc) =>
      Boolean(readableStoryStatus(
        stringField(doc, "status"),
        publishedChapterDocs.filter(
          (chapter) => idString(chapter, "storyId") === String(doc._id),
        ).length,
      )),
    )
    .sort((first, second) => isoField(second, "updatedAt").localeCompare(isoField(first, "updatedAt")));

  const storyDocsBySlug = new Map<string, Doc>();
  const chapterDocsByStorySlug = new Map<string, Doc[]>();

  const stories = await Promise.all(
    publicStoryDocs.map(async (doc) => {
      const slug = stringField(doc, "slug");
      storyDocsBySlug.set(slug, doc);

      const chaptersForStory = publishedChapterDocs.filter(
        (chapter) => idString(chapter, "storyId") === String(doc._id),
      );
      chapterDocsByStorySlug.set(slug, chaptersForStory);

      return storyFromDoc(ctx, doc, chaptersForStory, tagsById, seriesById);
    }),
  );

  return {
    archive: {
      source: "convex",
      tags,
      series,
      stories,
      socialAccounts: socialDocs.sort(bySortOrder).map(socialFromDoc),
      bulletin: bulletinDocs
        .sort((a, b) => (b.createdAt as number) - (a.createdAt as number))
        .map((doc) => ({
          id: String(doc._id),
          title: optionalStringField(doc, "title"),
          body: stringField(doc, "body"),
          pinned: doc.pinned === true,
          createdAt: isoField(doc, "createdAt"),
        })),
    } satisfies ArchiveDto,
    storyDocsBySlug,
    chapterDocsByStorySlug,
  };
}

async function getPublicStoryDoc(ctx: PublicCtx, slug: string) {
  if (!slug) {
    return null;
  }
  const story = (await ctx.db
    .query("stories")
    .withIndex("by_slug", (query) => query.eq("slug", slug))
    .unique()) as Doc | null;
  if (!story) {
    return null;
  }

  const publishedChapters = (await ctx.db
    .query("chapters")
    .withIndex("by_story_status_order", (query) =>
      query.eq("storyId", story._id as GenericId<"stories">),
    )
    .collect()) as Doc[];
  const publicChapterCount = publishedChapters.filter(
    (chapter) => stringField(chapter, "status") === "published",
  ).length;

  return readableStoryStatus(stringField(story, "status"), publicChapterCount)
    ? story
    : null;
}

async function getPublicSeriesDoc(ctx: PublicCtx, slug: string) {
  if (!slug) {
    return null;
  }
  const series = (await ctx.db
    .query("series")
    .withIndex("by_slug", (query) => query.eq("slug", slug))
    .unique()) as Doc | null;
  if (!series || stringField(series, "status") !== "published") {
    return null;
  }
  return series;
}

async function getPublicChapterDocs(
  ctx: PublicCtx,
  storySlug: string,
  chapterSlug: string,
) {
  const story = await getPublicStoryDoc(ctx, storySlug);
  if (!story || !chapterSlug) {
    return null;
  }

  const chapters = (await ctx.db
    .query("chapters")
    .withIndex("by_story_status_order", (query) =>
      query.eq("storyId", story._id as GenericId<"stories">),
    )
    .collect()) as Doc[];
  const chapter = chapters.find(
    (doc) =>
      stringField(doc, "status") === "published" &&
      stringField(doc, "slug") === chapterSlug,
  );

  return chapter ? { story, chapter } : null;
}

function socialFromDoc(doc: Doc): SocialAccountDto {
  return {
    platform: stringField(doc, "platform"),
    label: stringField(doc, "label"),
    url: stringField(doc, "url"),
    handle: optionalStringField(doc, "handle"),
  };
}

function commentFromDoc(doc: Doc): PublicCommentDto {
  return {
    id: String(doc._id),
    body: stringField(doc, "body"),
    createdAt: isoField(doc, "createdAt"),
    editedAt: isoOptional(doc, "editedAt"),
  };
}

async function visibleChapterComments(
  ctx: QueryCtx,
  chapterId: GenericId<"chapters">,
) {
  const comments = (await ctx.db
    .query("comments")
    .withIndex("by_chapter_status_created", (query) =>
      query.eq("chapterId", chapterId),
    )
    .collect()) as Doc[];

  return comments
    .filter(
      (comment) =>
        stringField(comment, "status") === "visible" &&
        stringField(comment, "targetType") === "chapter",
    )
    .sort(byCreatedDesc)
    .map(commentFromDoc);
}

async function storyFromDoc(
  ctx: QueryCtx,
  doc: Doc,
  chapterDocs: Doc[],
  tagsById: Map<string, TagDto>,
  seriesById: Map<string, SeriesDto>,
): Promise<StoryDto> {
  const tagSlugs = idsField(doc, "tagIds")
    .map((id) => tagsById.get(id)?.slug)
    .filter((slug): slug is string => Boolean(slug));
  const warningSlugs = idsField(doc, "warningTagIds")
    .map((id) => tagsById.get(id)?.slug)
    .filter((slug): slug is string => Boolean(slug));
  const series = seriesById.get(idString(doc, "seriesId"));

  return {
    slug: stringField(doc, "slug"),
    title: stringField(doc, "title"),
    synopsis: stringField(doc, "synopsis"),
    authorNote: optionalStringField(doc, "authorNote"),
    status: readableStoryStatus(stringField(doc, "status"), chapterDocs.length) ?? "ongoing",
    seriesSlug: series?.slug,
    series,
    featured: booleanField(doc, "featured"),
    oneShot: booleanField(doc, "oneShot"),
    coverUrl: await coverUrl(ctx, doc),
    visionUrl: await coverUrl(ctx, doc, "visionAssetId"),
    tagSlugs,
    warningSlugs,
    tags: tagSlugs
      .map((slug) => [...tagsById.values()].find((tag) => tag.slug === slug))
      .filter((tag): tag is TagDto => Boolean(tag)),
    warnings: warningSlugs
      .map((slug) => [...tagsById.values()].find((tag) => tag.slug === slug))
      .filter((tag): tag is TagDto => Boolean(tag)),
    updatedAt: isoField(doc, "latestPublishedAt") || isoField(doc, "updatedAt"),
    chapters: chapterDocs.map(chapterFromDoc),
  };
}

function tagFromDoc(doc: Doc): TagDto {
  const kind = stringField(doc, "kind");
  return {
    slug: stringField(doc, "slug"),
    label: stringField(doc, "name"),
    kind: kind === "warning" || kind === "trope" ? kind : "genre",
    note: optionalStringField(doc, "authorNote") ?? optionalStringField(doc, "description"),
  };
}

function seriesFromDoc(doc: Doc): SeriesDto {
  return {
    slug: stringField(doc, "slug"),
    title: stringField(doc, "title"),
    summary: optionalStringField(doc, "description") ?? "",
    authorNote: optionalStringField(doc, "authorNote"),
    position: optionalNumberField(doc, "sortOrder") ?? doc._creationTime,
  };
}

function chapterFromDoc(doc: Doc): ChapterDto {
  return {
    slug: stringField(doc, "slug"),
    title: stringField(doc, "title"),
    position: optionalNumberField(doc, "sortOrder") ?? doc._creationTime,
    status: "published",
    publishedAt: isoField(doc, "publishedAt"),
    wordCount: optionalNumberField(doc, "wordCount"),
    songUrl: optionalStringField(doc, "songUrl"),
    songLabel: optionalStringField(doc, "songLabel"),
    blocks: [],
  };
}

function blockFromDoc(doc: Doc): ChapterBlockDto | undefined {
  const kind = stringField(doc, "kind");
  if (kind === "sceneBreak") {
    return { type: "sceneBreak" };
  }
  if (kind === "blockquote") {
    return { type: "blockquote", text: blockText(doc), spans: blockSpans(doc), ...(doc.redacted === true ? { redacted: true as const } : {}) };
  }
  if (kind === "paragraph" || kind === "heading") {
    return { type: "paragraph", text: blockText(doc), spans: blockSpans(doc), ...(doc.redacted === true ? { redacted: true as const } : {}) };
  }
  return undefined;
}

async function coverUrl(ctx: QueryCtx, story: Doc, field = "coverAssetId") {
  const coverAssetId = optionalStringField(story, field);
  if (!coverAssetId) {
    return undefined;
  }
  const cover = (await ctx.db.get(coverAssetId as GenericId<"coverAssets">)) as
    | Doc
    | null;
  const storageId = cover ? optionalStringField(cover, "storageId") : undefined;
  if (!storageId) {
    return undefined;
  }
  return (
    (await ctx.storage.getUrl(storageId as GenericId<"_storage">)) ?? undefined
  );
}

function bySortOrder(first: Doc, second: Doc) {
  return (
    (optionalNumberField(first, "sortOrder") ?? first._creationTime) -
    (optionalNumberField(second, "sortOrder") ?? second._creationTime)
  );
}

function byCreatedDesc(first: Doc, second: Doc) {
  return (
    (optionalNumberField(second, "createdAt") ?? second._creationTime) -
    (optionalNumberField(first, "createdAt") ?? first._creationTime)
  );
}

function blockText(doc: Doc) {
  const text = optionalStringField(doc, "text");
  if (text) {
    return text;
  }
  const spans = doc.spans;
  if (!Array.isArray(spans)) {
    return "";
  }
  return spans
    .map((span) =>
      span && typeof span === "object" && "text" in span
        ? String(span.text ?? "")
        : "",
    )
    .join("");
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

function stringField(doc: Doc, key: string) {
  const value = doc[key];
  return typeof value === "string" ? value : "";
}

function optionalStringField(doc: Doc, key: string) {
  const value = doc[key];
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function booleanField(doc: Doc, key: string) {
  return doc[key] === true;
}

function optionalNumberField(doc: Doc | null | undefined, key: string) {
  const value = doc?.[key];
  return typeof value === "number" ? value : undefined;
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
  const value = doc[key];
  return typeof value === "number" ? new Date(value).toISOString() : "";
}

function isoOptional(doc: Doc, key: string) {
  const value = isoField(doc, key);
  return value || undefined;
}

function commentErrorCode(
  code: "empty" | "too_long" | "link" | "spam" | "honeypot" | "too_fast",
) {
  if (code === "empty") {
    return "COMMENT_BODY_EMPTY";
  }
  if (code === "too_long") {
    return "COMMENT_BODY_TOO_LONG";
  }
  if (code === "link") {
    return "COMMENT_LINK_FORBIDDEN";
  }
  if (code === "spam") {
    return "COMMENT_SPAM_PATTERN";
  }
  if (code === "honeypot") {
    return "COMMENT_HONEYPOT";
  }
  return "COMMENT_TOO_FAST";
}

function normalizeSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// ---- Anonymous reading stats: daily counters only (no IPs, no ids). ----
const STAT_KEY = /^[a-z]+(:[a-z0-9-]+){0,3}$/;

export const track = mutationGeneric({
  args: {
    storySlug: v.optional(v.string()),
    chapterSlug: v.optional(v.string()),
    kind: v.union(v.literal("view"), v.literal("finish"), v.literal("event")),
    event: v.optional(v.string()),
    newVisitor: v.optional(v.boolean()),
    source: v.optional(v.string()),
    device: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // Day and hour in Chloe's time zone (UTC+7).
    const local = new Date(Date.now() + 7 * 3600 * 1000);
    const day = local.toISOString().slice(0, 10);
    const keys: string[] = [];
    const s = args.storySlug ? args.storySlug.slice(0, 80) : "";
    const c = args.chapterSlug ? args.chapterSlug.slice(0, 80) : "";
    if (args.kind === "view") {
      keys.push("views", `hour:${local.getUTCHours()}`);
      if (s) keys.push(`story:${s}`);
      if (s && c) keys.push(`chapter:${s}:${c}`);
      if (args.newVisitor) {
        keys.push("visitors");
        if (args.device === "phone" || args.device === "computer") keys.push(`device:${args.device}`);
        const src = (args.source ?? "direct").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 30) || "direct";
        keys.push(`source:${src}`);
      }
    } else if (args.kind === "finish" && s && c) {
      keys.push("finishes", `finish:${s}:${c}`);
    } else if (args.kind === "event" && args.event && ["redact", "vision", "song"].includes(args.event)) {
      keys.push("engage", `event:${args.event}`);
    }
    for (const key of keys) {
      if (!STAT_KEY.test(key)) continue;
      const row = (await ctx.db
        .query("statDaily")
        .withIndex("by_day_key", (q: any) => q.eq("day", day).eq("key", key))
        .first()) as Doc | null;
      if (row) await ctx.db.patch(row._id, { count: (row.count as number) + 1 } as never);
      else await ctx.db.insert("statDaily", { day, key, count: 1 } as never);
    }
    return null;
  },
});
