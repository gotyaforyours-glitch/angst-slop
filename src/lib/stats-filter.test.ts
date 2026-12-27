import { describe, expect, it } from "vitest";
import { finishSeconds, looksAutomated } from "./stats-filter";

describe("stats filter", () => {
  it("ignores bots and automated browsers", () => {
    expect(looksAutomated("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", false)).toBe(true);
    expect(looksAutomated("Mozilla/5.0 (compatible; GPTBot/1.2)", false)).toBe(true);
    expect(looksAutomated("Mozilla/5.0 (X11; Linux x86_64) HeadlessChrome/140.0.0.0 Safari/537.36", false)).toBe(true);
    expect(looksAutomated("Mozilla/5.0 (Windows NT 10.0) Chrome/140.0.0.0 Safari/537.36", true)).toBe(true);
    expect(looksAutomated("", false)).toBe(true);
  });

  it("counts real browsers, including Facebook and Instagram in-app ones", () => {
    const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148";
    expect(looksAutomated("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0.0.0 Safari/537.36", false)).toBe(false);
    expect(looksAutomated(`${iphone} Instagram 350.0.0.0`, false)).toBe(false);
    expect(looksAutomated(`${iphone} [FBAN/FBIOS;FBAV/480.0.0.0]`, undefined)).toBe(false);
  });

  it("needs a believable reading time", () => {
    expect(finishSeconds(100)).toBe(10);
    expect(finishSeconds(4500)).toBe(300);
  });
});
