import { mutationGeneric, queryGeneric } from "convex/server";
import type {
  GenericDataModel,
  GenericMutationCtx,
  GenericQueryCtx,
} from "convex/server";
import { v, type GenericId } from "convex/values";
import { validateCommentBody } from "../src/lib/comments";
import { readableStoryStatus } from "../src/lib/public-story-policy";

type QueryCtx = GenericQueryCtx<GenericDataModel>;
type MutationCtx = GenericMutationCtx<GenericDataModel>;
type PublicCtx = QueryCtx | MutationCtx;
type Doc = Record<string, unknown> & {
  _id: GenericId<string>;
  _creationTime: number;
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
  position: number;
};

type ChapterBlockDto =
  | { type: "paragraph"; text: string; spans?: RichTextSpanDto[] }
  | { type: "blockquote"; text: string; spans?: RichTextSpanDto[] }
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
  blocks: ChapterBlockDto[];
};

type StoryDto = {
  slug: string;
  title: string;
  synopsis: string;
  status: "ongoing" | "completed";
  seriesSlug?: string;
  series?: SeriesDto;
  featured: boolean;
  coverUrl?: string;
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

    const chapters = story.chapters.map((chapter) =>
      chapter.slug === args.chapterSlug ? { ...chapter, blocks } : chapter,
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

export const submitStoryComment = mutationGeneric({
  args: {
    storySlug: v.string(),
    body: v.string(),
  },
  handler: async (ctx, args) => {
    const validation = validateCommentBody(args.body);
    if (!validation.ok) {
      throw new Error(`${commentErrorCode(validation.code)}: ${validation.message}`);
    }

    const story = await getPublicStoryDoc(ctx, normalizeSlug(args.storySlug));
    if (!story) {
      throw new Error("COMMENT_TARGET_NOT_FOUND: story was not found.");
    }

    const now = Date.now();
    const id = await ctx.db.insert("comments", {
      storyId: story._id as GenericId<"stories">,
      targetType: "story",
      body: validation.body,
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
    body: v.string(),
  },
  handler: async (ctx, args) => {
    const validation = validateCommentBody(args.body);
    if (!validation.ok) {
      throw new Error(`${commentErrorCode(validation.code)}: ${validation.message}`);
    }

    const target = await getPublicChapterDocs(
      ctx,
      normalizeSlug(args.storySlug),
      normalizeSlug(args.chapterSlug),
    );
    if (!target) {
      throw new Error("COMMENT_TARGET_NOT_FOUND: chapter was not found.");
    }

    const now = Date.now();
    const id = await ctx.db.insert("comments", {
      storyId: target.story._id as GenericId<"stories">,
      chapterId: target.chapter._id as GenericId<"chapters">,
      targetType: "chapter",
      body: validation.body,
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
    status: readableStoryStatus(stringField(doc, "status"), chapterDocs.length) ?? "ongoing",
    seriesSlug: series?.slug,
    series,
    featured: booleanField(doc, "featured"),
    coverUrl: await coverUrl(ctx, doc),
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
    blocks: [],
  };
}

function blockFromDoc(doc: Doc): ChapterBlockDto | undefined {
  const kind = stringField(doc, "kind");
  if (kind === "sceneBreak") {
    return { type: "sceneBreak" };
  }
  if (kind === "blockquote") {
    return { type: "blockquote", text: blockText(doc), spans: blockSpans(doc) };
  }
  if (kind === "paragraph" || kind === "heading") {
    return { type: "paragraph", text: blockText(doc), spans: blockSpans(doc) };
  }
  return undefined;
}

async function coverUrl(ctx: QueryCtx, story: Doc) {
  const coverAssetId = optionalStringField(story, "coverAssetId");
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

function optionalNumberField(doc: Doc, key: string) {
  const value = doc[key];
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

function commentErrorCode(code: "empty" | "too_long" | "link") {
  if (code === "empty") {
    return "COMMENT_BODY_EMPTY";
  }
  if (code === "too_long") {
    return "COMMENT_BODY_TOO_LONG";
  }
  return "COMMENT_LINK_FORBIDDEN";
}

function normalizeSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
