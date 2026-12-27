const BOT_UA =
  /bot\b|bot\/|crawl|spider|slurp|headless|lighthouse|pagespeed|facebookexternalhit|facebookcatalog|meta-external|embedly|python|curl|wget|axios|phantomjs|puppeteer|playwright|selenium/i;

/** Seconds a page must be on screen before it counts as a view. */
export const VIEW_SECONDS = 5;
/** Faster than this isn't reading, even for skimmers. */
const MAX_WORDS_PER_SECOND = 15;
const MIN_FINISH_SECONDS = 10;

export function looksAutomated(userAgent: string, webdriver: boolean | undefined) {
  return Boolean(webdriver) || !userAgent || BOT_UA.test(userAgent);
}

export function finishSeconds(words: number) {
  return Math.max(MIN_FINISH_SECONDS, Math.ceil(words / MAX_WORDS_PER_SECOND));
}
