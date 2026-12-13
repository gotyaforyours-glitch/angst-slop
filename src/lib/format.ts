import type { ChapterBlock } from "./sample-content";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const WORDS_PER_MINUTE = 235;

/**
 * Format an ISO date deterministically (UTC) so server and client render the
 * same string. Example: "30 May 2026".
 */
export function formatDate(iso: string): string {
  const date = new Date(iso);
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/** Short month with year. Example: "13 Dec 2026". */
export function formatDateCompact(iso: string): string {
  const date = new Date(iso);
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()].slice(0, 3)} ${date.getUTCFullYear()}`;
}

/** Compact variant without the year. Example: "30 May". */
export function formatDateShort(iso: string): string {
  const date = new Date(iso);
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()].slice(0, 3)}`;
}

/** CMS scheduling format with exact time and timezone. */
export function formatScheduledDateTime(
  iso: string,
  timeZone?: string,
): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone,
    timeZoneName: "short",
  }).format(new Date(iso));
}

export function formatExactTimestamp(iso: string, timeZone = "UTC"): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZone,
    timeZoneName: "short",
  }).format(new Date(iso));
}

export function formatDateTimeLocalInput(
  iso: string,
  timezoneOffsetMinutes = new Date(iso).getTimezoneOffset(),
): string {
  const date = new Date(iso);
  const localTime = date.getTime() - timezoneOffsetMinutes * 60_000;
  return new Date(localTime).toISOString().slice(0, 16);
}

export function localTimeZoneLabel(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "local time";
}

/** Group thousands with commas without relying on the host locale. */
export function formatNumber(value: number): string {
  return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function countWords(blocks: ChapterBlock[]): number {
  return blocks.reduce((total, block) => {
    if (block.type === "paragraph" || block.type === "blockquote") {
      const trimmed = (block.spans?.map((span) => span.text).join("") ?? block.text).trim();
      return total + (trimmed ? trimmed.split(/\s+/).length : 0);
    }
    return total;
  }, 0);
}

export function formatWordCount(count: number): string {
  return `${formatNumber(count)} ${count === 1 ? "word" : "words"}`;
}

export function readingMinutes(wordCount: number): number {
  return Math.max(1, Math.round(wordCount / WORDS_PER_MINUTE));
}

export function formatReadingTime(wordCount: number): string {
  const minutes = readingMinutes(wordCount);
  return `${minutes} min read`;
}
