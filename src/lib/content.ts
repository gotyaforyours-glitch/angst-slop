import { cache } from "react";
import { ConvexHttpClient } from "convex/browser";
import { makeFunctionReference } from "convex/server";
import {
  getAllSeries as getSampleSeries,
  getPublishedChapter as getSamplePublishedChapter,
  getPublishedChapters as getSamplePublishedChapters,
  getPublishedStories as getSamplePublishedStories,
  getSeries as getSampleSeriesBySlug,
  getTag as getSampleTag,
  tags as sampleTags,
  type Chapter,
  type ChapterBlock,
  type Series,
  type Story,
  type StoryStatus,
  type Tag,
  type TagKind,
} from "./sample-content";
import { countWords } from "./format";

export type { Chapter, ChapterBlock, Series, StoryStatus, Tag, TagKind };

export type PublicStory = Omit<Story, "chapters"> & {
  chapters: Chapter[];
  series?: Series;
  tags: Tag[];
  warnings: Tag[];
};

export type SeriesWithStories = Series & {
  stories: PublicStory[];
};

export type TagWithCount = Tag & {
  storyCount: number;
};

export type PublicArchive = {
  source: "convex" | "sample";
  tags: Tag[];
  series: Series[];
  stories: PublicStory[];
  socialAccounts: PublicSocialAccount[];
};

export type PublicSocialAccount = {
  platform: string;
  label: string;
  url: string;
  handle?: string;
};

export type ReaderContent = {
  story: PublicStory;
  chapter: Chapter;
  chapters: Chapter[];
  previous?: Chapter;
  next?: Chapter;
};

const getArchiveRef = makeFunctionReference<
  "query",
  Record<string, never>,
  PublicArchive
>("public:getArchive");

const getReaderRef = makeFunctionReference<
  "query",
  { storySlug: string; chapterSlug: string },
  ReaderContent | null
>("public:getReader");

function configuredConvexUrl() {
  const value = process.env.NEXT_PUBLIC_CONVEX_URL?.trim();
  if (!value || value.includes("your-convex-deployment")) {
    return undefined;
  }
  return value;
}

function createConvexClient() {
  const convexUrl = configuredConvexUrl();
  return convexUrl ? new ConvexHttpClient(convexUrl) : undefined;
}

function byUpdatedDesc(first: PublicStory, second: PublicStory) {
  return (
    new Date(second.updatedAt).getTime() - new Date(first.updatedAt).getTime()
  );
}

function tagList(slugs: string[]) {
  return slugs
    .map((slug) => getSampleTag(slug))
    .filter((tag): tag is Tag => Boolean(tag));
}

function enrichSampleStory(story: Story): PublicStory {
  const series = story.seriesSlug ? getSampleSeriesBySlug(story.seriesSlug) : undefined;
  return {
    ...story,
    chapters: getSamplePublishedChapters(story),
    series,
    tags: tagList(story.tagSlugs),
    warnings: tagList(story.warningSlugs),
  };
}

function sampleArchive(): PublicArchive {
  return {
    source: "sample",
    tags: sampleTags,
    series: getSampleSeries(),
    stories: getSamplePublishedStories().map(enrichSampleStory),
    socialAccounts: [],
  };
}

export function shouldUseSampleArchive(archive: PublicArchive) {
  return archive.stories.length === 0;
}

export const getPublicArchive = cache(async (): Promise<PublicArchive> => {
  const convex = createConvexClient();
  if (!convex) {
    return sampleArchive();
  }

  const archive = await convex.query(getArchiveRef, {});
  if (shouldUseSampleArchive(archive)) {
    return sampleArchive();
  }

  return { ...archive, source: "convex" };
});

export const getHomeContent = cache(async () => {
  const archive = await getPublicArchive();
  const latest = [...archive.stories].sort(byUpdatedDesc);
  const featured = latest.filter((story) => story.featured);
  const totalChapters = archive.stories.reduce(
    (sum, story) => sum + story.chapters.length,
    0,
  );

  return {
    archive,
    featured,
    latest,
    totalChapters,
    ongoingCount: getStoriesByStatusFromArchive(archive, "ongoing").length,
    completedCount: getStoriesByStatusFromArchive(archive, "completed").length,
    seriesCount: archive.series.length,
    lastUpdated: latest[0]?.updatedAt,
  };
});

export const getTagsContent = cache(async () => {
  const archive = await getPublicArchive();
  const tags = archive.tags.map((tag) => ({
    ...tag,
    storyCount: getStoriesByTagFromArchive(archive, tag.slug).length,
  }));

  return {
    genres: tags.filter((tag) => tag.kind === "genre" && tag.storyCount > 0),
    tropes: tags.filter((tag) => tag.kind === "trope" && tag.storyCount > 0),
    warnings: tags.filter((tag) => tag.kind === "warning"),
  };
});

export const getTagContent = cache(async (tagSlug: string) => {
  const archive = await getPublicArchive();
  const tag = archive.tags.find((item) => item.slug === tagSlug);
  if (!tag) {
    return null;
  }

  return {
    tag,
    stories: getStoriesByTagFromArchive(archive, tagSlug),
  };
});

export const getStatusContent = cache(async (status: "ongoing" | "completed") => {
  const archive = await getPublicArchive();
  return getStoriesByStatusFromArchive(archive, status);
});

export const getSeriesIndexContent = cache(async () => {
  const archive = await getPublicArchive();
  return archive.series.map((series) => withSeriesStories(archive, series));
});

export const getSeriesContent = cache(async (seriesSlug: string) => {
  const archive = await getPublicArchive();
  const series = archive.series.find((item) => item.slug === seriesSlug);
  if (!series) {
    return null;
  }
  return withSeriesStories(archive, series);
});

export const getStoryHubContent = cache(async (storySlug: string) => {
  const archive = await getPublicArchive();
  const story = archive.stories.find((item) => item.slug === storySlug);
  if (!story) {
    return null;
  }
  const siblings = story.seriesSlug
    ? archive.stories.filter(
        (item) => item.seriesSlug === story.seriesSlug && item.slug !== story.slug,
      )
    : [];

  return { story, siblings };
});

export const getReaderContent = cache(
  async (storySlug: string, chapterSlug: string): Promise<ReaderContent | null> => {
    const convex = createConvexClient();
    if (convex) {
      const reader = await convex.query(getReaderRef, { storySlug, chapterSlug });
      if (reader) {
        return reader;
      }

      const archive = await convex.query(getArchiveRef, {});
      if (!shouldUseSampleArchive(archive)) {
        return null;
      }
    }

    const story = getSamplePublishedStories()
      .map(enrichSampleStory)
      .find((item) => item.slug === storySlug);
    if (!story) {
      return null;
    }

    const chapter = getSamplePublishedChapter(story, chapterSlug);
    if (!chapter) {
      return null;
    }

    const chapters = story.chapters;
    const index = chapters.findIndex((item) => item.slug === chapterSlug);

    return {
      story,
      chapter,
      chapters,
      previous: index > 0 ? chapters[index - 1] : undefined,
      next: index >= 0 && index < chapters.length - 1 ? chapters[index + 1] : undefined,
    };
  },
);

export function getFirstPublishedChapter(story: PublicStory) {
  return story.chapters[0];
}

export function getLatestPublishedChapter(story: PublicStory) {
  return story.chapters[story.chapters.length - 1];
}

export function chapterWordCount(chapter: Chapter) {
  return chapter.wordCount ?? countWords(chapter.blocks);
}

function getStoriesByStatusFromArchive(
  archive: PublicArchive,
  status: Extract<StoryStatus, "ongoing" | "completed">,
) {
  return archive.stories.filter((story) => story.status === status);
}

function getStoriesByTagFromArchive(archive: PublicArchive, tagSlug: string) {
  return archive.stories.filter(
    (story) =>
      story.tagSlugs.includes(tagSlug) || story.warningSlugs.includes(tagSlug),
  );
}

function withSeriesStories(
  archive: PublicArchive,
  series: Series,
): SeriesWithStories {
  return {
    ...series,
    stories: archive.stories.filter((story) => story.seriesSlug === series.slug),
  };
}
