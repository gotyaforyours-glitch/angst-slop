export type StoryStatus = "draft" | "ongoing" | "completed" | "hidden";
export type ChapterStatus = "draft" | "scheduled" | "published";
export type TagKind = "genre" | "trope" | "warning";

export type Tag = {
  slug: string;
  label: string;
  kind: TagKind;
  note?: string;
};

export type TextMark = "bold" | "italic";

export type RichTextSpan = {
  text: string;
  marks?: TextMark[];
};

export type ChapterBlock =
  | {
      type: "paragraph";
      text: string;
      spans?: RichTextSpan[];
      redacted?: boolean;
    }
  | {
      type: "blockquote";
      text: string;
      spans?: RichTextSpan[];
      redacted?: boolean;
    }
  | {
      type: "sceneBreak";
    };

export type Chapter = {
  slug: string;
  title: string;
  position: number;
  status: ChapterStatus;
  publishedAt?: string;
  scheduledFor?: string;
  wordCount?: number;
  songUrl?: string;
  songLabel?: string;
  photoUrls?: string[];
  blocks: ChapterBlock[];
};

export type Story = {
  slug: string;
  title: string;
  synopsis: string;
  authorNote?: string;
  status: StoryStatus;
  seriesSlug?: string;
  featured: boolean;
  oneShot?: boolean;
  coverUrl?: string;
  visionUrl?: string;
  tagSlugs: string[];
  warningSlugs: string[];
  updatedAt: string;
  chapters: Chapter[];
};

export type Series = {
  slug: string;
  title: string;
  summary: string;
  authorNote?: string;
  position: number;
};

export const tags: Tag[] = [
  { slug: "literary-angst", label: "Literary angst", kind: "genre" },
  { slug: "domestic-drama", label: "Domestic drama", kind: "genre" },
  { slug: "quiet-horror", label: "Quiet horror", kind: "genre" },
  { slug: "hurt-comfort", label: "Hurt/comfort", kind: "trope" },
  { slug: "unreliable-narrator", label: "Unreliable narrator", kind: "trope" },
  { slug: "found-family", label: "Found family", kind: "trope" },
  { slug: "second-person-grief", label: "Second-person grief", kind: "trope" },
  {
    slug: "estrangement-and-reconciliation",
    label: "Estrangement and reconciliation",
    kind: "trope",
  },
  {
    slug: "grief",
    label: "Grief",
    kind: "warning",
    note: "Sustained references to loss.",
  },
  {
    slug: "family-conflict",
    label: "Family conflict",
    kind: "warning",
  },
  {
    slug: "terminal-illness",
    label: "Terminal illness",
    kind: "warning",
    note: "A central character is dying.",
  },
  {
    slug: "addiction",
    label: "Addiction",
    kind: "warning",
    note: "Recognized in the catalog; no published story currently carries it.",
  },
];

export const series: Series[] = [
  {
    slug: "weather-in-the-house",
    title: "Weather in the House",
    summary:
      "Linked stories about quiet departures, old rooms, and the lies people keep as shelter.",
    position: 1,
  },
  {
    slug: "tenements",
    title: "Tenements",
    summary:
      "Stories set in one narrow building, where the walls are thin and the histories are thinner.",
    position: 2,
  },
];

export const stories: Story[] = [
  {
    slug: "all-the-rooms-stay-cold",
    title: "All the Rooms Stay Cold",
    synopsis:
      "Mara returns to the family house after a long absence and finds every room arranged around what nobody says aloud.",
    status: "ongoing",
    seriesSlug: "weather-in-the-house",
    featured: true,
    tagSlugs: ["literary-angst", "hurt-comfort", "unreliable-narrator"],
    warningSlugs: ["grief", "family-conflict"],
    updatedAt: "2026-05-30T10:00:00.000Z",
    chapters: [
      {
        slug: "the-kitchen-light",
        title: "The Kitchen Light",
        position: 1,
        status: "published",
        publishedAt: "2026-05-28T10:00:00.000Z",
        blocks: [
          {
            type: "paragraph",
            text: "The kitchen light had been left on for years, or else it only felt that way when Mara saw it from the road.",
          },
          {
            type: "paragraph",
            text: "No one came to the door. That was the first kindness the house offered her, and she stood on the step long enough to accept it before she let herself in.",
          },
          { type: "sceneBreak" },
          {
            type: "blockquote",
            text: "You cannot inherit a silence. You can only learn where it was kept.",
          },
          {
            type: "paragraph",
            text: "By morning, every cup in the cabinet had a thin ring of dust inside it, the way a tide leaves a line on stone. She washed them all and set them back exactly as she had found them.",
          },
        ],
      },
      {
        slug: "the-hallway-phone",
        title: "The Hallway Phone",
        position: 2,
        status: "published",
        publishedAt: "2026-05-30T10:00:00.000Z",
        blocks: [
          {
            type: "paragraph",
            text: "The phone was still mounted in the hallway, beige and patient, waiting for the kind of call people stopped making.",
          },
          {
            type: "paragraph",
            text: "Mara lifted the receiver and heard nothing but the soft weather of an empty line. She held it to her ear anyway, the way you keep talking to someone after the train has already pulled them out of reach.",
          },
          { type: "sceneBreak" },
          {
            type: "paragraph",
            text: "There was a number written on the wall in pencil, half rubbed away. She did not dial it. She wrote it on her hand instead, as if a thing carried on the body could not be lost the way a thing on a wall could.",
          },
        ],
      },
      {
        slug: "north-bedroom",
        title: "North Bedroom",
        position: 3,
        status: "draft",
        blocks: [
          {
            type: "paragraph",
            text: "This draft chapter is intentionally hidden from public helpers.",
          },
        ],
      },
      {
        slug: "the-locked-study",
        title: "The Locked Study",
        position: 4,
        status: "scheduled",
        scheduledFor: "2026-06-06T10:00:00.000Z",
        blocks: [
          {
            type: "paragraph",
            text: "This scheduled chapter must never appear in public counts, links, or the reader before its time.",
          },
        ],
      },
    ],
  },
  {
    slug: "salt-in-the-carpet",
    title: "Salt in the Carpet",
    synopsis:
      "A completed standalone about a locked apartment, a missing apology, and a narrator who remembers too late.",
    status: "completed",
    featured: true,
    tagSlugs: ["literary-angst", "hurt-comfort"],
    warningSlugs: ["grief"],
    updatedAt: "2026-05-22T10:00:00.000Z",
    chapters: [
      {
        slug: "inventory",
        title: "Inventory",
        position: 1,
        status: "published",
        publishedAt: "2026-05-21T10:00:00.000Z",
        blocks: [
          {
            type: "paragraph",
            text: "At noon she counted the objects left behind and wrote them down with the care of someone making a prayer from evidence.",
          },
          {
            type: "paragraph",
            text: "Three keys. One glass. A towel stiff with salt from a winter she had not survived honestly.",
          },
          { type: "sceneBreak" },
          {
            type: "paragraph",
            text: "The apology was not on the list because it had never existed as an object. You cannot inventory a thing that was only ever owed.",
          },
        ],
      },
      {
        slug: "receipt",
        title: "Receipt",
        position: 2,
        status: "published",
        publishedAt: "2026-05-22T10:00:00.000Z",
        blocks: [
          {
            type: "paragraph",
            text: "The receipt was too faded to prove anything except that she had once believed proof would help.",
          },
          {
            type: "blockquote",
            text: "We keep the paper long after we have forgotten what we bought, and longer still after we have lost the person we bought it for.",
          },
          {
            type: "paragraph",
            text: "She folded it back along its old creases and returned it to the drawer, where it would go on fading whether or not anyone was reading it.",
          },
        ],
      },
    ],
  },
  {
    slug: "the-hour-between-trains",
    title: "The Hour Between Trains",
    synopsis:
      "You have an hour in a station you used to share with him, and the timetable keeps offering you somewhere to go.",
    status: "ongoing",
    featured: false,
    tagSlugs: ["literary-angst", "second-person-grief"],
    warningSlugs: ["grief"],
    updatedAt: "2026-05-27T10:00:00.000Z",
    chapters: [
      {
        slug: "platform-nine",
        title: "Platform Nine",
        position: 1,
        status: "published",
        publishedAt: "2026-05-24T10:00:00.000Z",
        blocks: [
          {
            type: "paragraph",
            text: "You arrive an hour early out of a habit you learned from him, and the station does the thing stations do: it holds you between one place you have left and another you have not chosen.",
          },
          {
            type: "paragraph",
            text: "The departures board turns over its letters with a sound like applause heard from very far away.",
          },
          { type: "sceneBreak" },
          {
            type: "paragraph",
            text: "You buy a coffee you do not want so that your hands have something to be honest about.",
          },
        ],
      },
      {
        slug: "the-quiet-car",
        title: "The Quiet Car",
        position: 2,
        status: "published",
        publishedAt: "2026-05-27T10:00:00.000Z",
        blocks: [
          {
            type: "paragraph",
            text: "You take the quiet car because the silence there is a rule everyone has agreed to, and agreed silence is so much easier to carry than the other kind.",
          },
          {
            type: "blockquote",
            text: "Grief is a country with excellent public transport. It will take you anywhere except back.",
          },
          {
            type: "paragraph",
            text: "Outside, the fields run past in the direction you came from, unspooling the distance as fast as the train can lay it down.",
          },
        ],
      },
    ],
  },
  {
    slug: "what-the-tide-kept",
    title: "What the Tide Kept",
    synopsis:
      "Two sisters meet at the coast to empty their mother's house, one tide and one argument at a time.",
    status: "completed",
    seriesSlug: "weather-in-the-house",
    featured: false,
    tagSlugs: ["domestic-drama", "estrangement-and-reconciliation"],
    warningSlugs: ["family-conflict"],
    updatedAt: "2026-05-12T10:00:00.000Z",
    chapters: [
      {
        slug: "low-water",
        title: "Low Water",
        position: 1,
        status: "published",
        publishedAt: "2026-05-10T10:00:00.000Z",
        blocks: [
          {
            type: "paragraph",
            text: "At low water the bay gave back everything it had been hiding: a shoe, a bottle, the dark ribs of a boat nobody remembered losing.",
          },
          {
            type: "paragraph",
            text: "Ros said it was beautiful. Mara said it was just the sea being honest for once, which was the closest the two of them came, that week, to agreeing.",
          },
        ],
      },
      {
        slug: "what-the-tide-kept-chapter",
        title: "What the Tide Kept",
        position: 2,
        status: "published",
        publishedAt: "2026-05-12T10:00:00.000Z",
        blocks: [
          {
            type: "paragraph",
            text: "They worked through the rooms the way the tide worked the shore, taking a little more each day and pretending not to notice what they left behind.",
          },
          { type: "sceneBreak" },
          {
            type: "paragraph",
            text: "By the last morning the house was almost empty, and the sisters stood in it like two people who have run out of furniture to put between themselves and an apology.",
          },
        ],
      },
    ],
  },
  {
    slug: "a-catalogue-of-everything-we-left-unsaid",
    title: "A Catalogue of Everything We Left Unsaid Before the Last Door Closed",
    synopsis:
      "A hospice volunteer keeps a private ledger of the conversations her patients never quite finish.",
    status: "completed",
    featured: false,
    tagSlugs: ["literary-angst", "found-family"],
    warningSlugs: ["grief", "terminal-illness"],
    updatedAt: "2026-04-30T10:00:00.000Z",
    chapters: [
      {
        slug: "the-first-entry",
        title: "The First Entry",
        position: 1,
        status: "published",
        publishedAt: "2026-04-28T10:00:00.000Z",
        blocks: [
          {
            type: "paragraph",
            text: "The first entry in the catalogue was not a sentence at all, only a name and a long dash, because Mr. Adair had died in the middle of deciding what to say.",
          },
          {
            type: "blockquote",
            text: "What we leave unsaid does not disappear. It moves into the people who were waiting to hear it.",
          },
          {
            type: "paragraph",
            text: "She closed the notebook and sat with him a while longer, in case the dash had more it wanted to become.",
          },
        ],
      },
      {
        slug: "the-last-entry",
        title: "The Last Entry",
        position: 2,
        status: "published",
        publishedAt: "2026-04-30T10:00:00.000Z",
        blocks: [
          {
            type: "paragraph",
            text: "By the end the catalogue had grown so heavy that she began to think of it less as a record and more as a kind of family, gathered from the edges of other people's good-byes.",
          },
          { type: "sceneBreak" },
          {
            type: "paragraph",
            text: "The last entry she ever wrote was her own name, followed by nothing, left open the way the others had taught her to leave things.",
          },
        ],
      },
    ],
  },
  {
    slug: "the-tenant-upstairs",
    title: "The Tenant Upstairs",
    synopsis:
      "The footsteps overhead keep the same hours you do, which would be a comfort if anyone lived up there.",
    status: "ongoing",
    seriesSlug: "tenements",
    featured: false,
    tagSlugs: ["quiet-horror", "unreliable-narrator"],
    warningSlugs: ["family-conflict"],
    updatedAt: "2026-05-18T10:00:00.000Z",
    chapters: [
      {
        slug: "footsteps",
        title: "Footsteps",
        position: 1,
        status: "published",
        publishedAt: "2026-05-18T10:00:00.000Z",
        blocks: [
          {
            type: "paragraph",
            text: "The footsteps started the night I moved in and kept the same hours I did, which the landlord said was impossible because the flat above had been empty for a year.",
          },
          {
            type: "paragraph",
            text: "I learned to walk softly so I could hear them better. I learned, too, that they had begun walking softly back.",
          },
          { type: "sceneBreak" },
          {
            type: "blockquote",
            text: "Every old building keeps one more tenant than the lease admits.",
          },
        ],
      },
    ],
  },
];

export function getTag(slug: string) {
  return tags.find((tag) => tag.slug === slug);
}

export function getTagsByKind(kind: TagKind) {
  return tags.filter((tag) => tag.kind === kind);
}

export function getSeries(slug: string) {
  return series.find((item) => item.slug === slug);
}

export function getAllSeries() {
  return [...series].sort((first, second) => first.position - second.position);
}

export function getPublishedStories() {
  return stories.filter(
    (story) => story.status !== "draft" && story.status !== "hidden",
  );
}

export function getFeaturedStories() {
  return getPublishedStories().filter((story) => story.featured);
}

export function getStoriesByStatus(status: "ongoing" | "completed") {
  return getPublishedStories().filter((story) => story.status === status);
}

export function getStoriesByTag(tagSlug: string) {
  return getPublishedStories().filter(
    (story) =>
      story.tagSlugs.includes(tagSlug) || story.warningSlugs.includes(tagSlug),
  );
}

export function getTagStoryCount(tagSlug: string) {
  return getStoriesByTag(tagSlug).length;
}

export function getStoriesBySeries(seriesSlug: string) {
  return getPublishedStories().filter((story) => story.seriesSlug === seriesSlug);
}

export function getSeriesStoryCount(seriesSlug: string) {
  return getStoriesBySeries(seriesSlug).length;
}

export function getLatestUpdates() {
  return [...getPublishedStories()].sort(
    (first, second) =>
      new Date(second.updatedAt).getTime() - new Date(first.updatedAt).getTime(),
  );
}

export function getStory(slug: string) {
  return getPublishedStories().find((story) => story.slug === slug);
}

export function getPublishedChapters(story: Story) {
  return [...story.chapters]
    .filter((chapter) => chapter.status === "published")
    .sort((first, second) => first.position - second.position);
}

export function getFirstPublishedChapter(story: Story) {
  return getPublishedChapters(story)[0];
}

export function getLatestPublishedChapter(story: Story) {
  const chapters = getPublishedChapters(story);
  return chapters[chapters.length - 1];
}

export function getPublishedChapter(story: Story, chapterSlug: string) {
  return getPublishedChapters(story).find(
    (chapter) => chapter.slug === chapterSlug,
  );
}

export function getAdjacentChapters(story: Story, chapterSlug: string) {
  const chapters = getPublishedChapters(story);
  const index = chapters.findIndex((chapter) => chapter.slug === chapterSlug);

  return {
    previous: index > 0 ? chapters[index - 1] : undefined,
    next:
      index >= 0 && index < chapters.length - 1
        ? chapters[index + 1]
        : undefined,
  };
}
