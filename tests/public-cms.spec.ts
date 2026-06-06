import { expect, test } from "@playwright/test";

test("public homepage, story hub, and reader load", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("link", { name: /sorecandy salt air \/ old wounds/i }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /^Login$/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Login$/i })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Sign in$/i })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Sign up$/i })).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: /Stories for the ache that stayed/i }),
  ).toBeVisible();
  const firstStory = page.locator(".story-list .story-title-link").first();
  await expect(firstStory).toBeVisible();
  const storyTitle = await firstStory.innerText();
  const storyHref = await firstStory.getAttribute("href");
  expect(storyHref).toContain("/stories/");
  await page.goto(storyHref!);
  await expect(page.locator("h1")).toContainText(storyTitle);

  const firstChapter = page.locator(".chapter-list a").first();
  await expect(firstChapter).toBeVisible();
  const chapterTitle = await firstChapter.locator(".chapter-name").innerText();
  const chapterHref = await firstChapter.getAttribute("href");
  expect(chapterHref).toContain("/chapters/");
  await page.goto(chapterHref!);
  await expect(page.locator("h1")).toContainText(chapterTitle);
  await expect(page.locator(".reader-prose")).toBeVisible();
});

test("public routes do not initialize Clerk browser auth", async ({ page }) => {
  const clerkRequests: string[] = [];
  const clerkMessages: string[] = [];

  page.on("request", (request) => {
    if (request.url().includes("clerk.")) {
      clerkRequests.push(request.url());
    }
  });
  page.on("console", (message) => {
    if (message.text().includes("Clerk")) {
      clerkMessages.push(message.text());
    }
  });

  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Stories for the ache that stayed/i }),
  ).toBeVisible();

  expect(clerkRequests).toEqual([]);
  expect(clerkMessages).toEqual([]);
});

test("story comments render and reject links before submission", async ({ page }) => {
  await page.goto("/");
  const firstStory = page.locator(".story-list .story-title-link").first();
  await expect(firstStory).toBeVisible();
  const storyHref = await firstStory.getAttribute("href");
  expect(storyHref).toContain("/stories/");

  await page.goto(storyHref!);
  const comments = page.locator(".story-comments");
  await expect(
    comments.getByRole("heading", { name: /^Comments$/ }),
  ).toBeVisible();
  await expect(comments.getByLabel("Leave a comment")).toBeVisible();
  await expect(comments).not.toContainText(/Anonymous/i);

  await comments
    .getByLabel("Leave a comment")
    .fill("visit https://example.com");
  await comments.getByRole("button", { name: "Post comment" }).click();
  await expect(comments.getByRole("alert")).toContainText(
    "Comments cannot include links.",
  );
});

test("chapter comments render after reader navigation", async ({ page }) => {
  await page.goto("/");
  await page.locator(".story-list .story-title-link").first().click();
  const chapterHref = await page.locator(".chapter-list a").first().getAttribute("href");
  expect(chapterHref).toContain("/chapters/");
  await page.goto(chapterHref!);
  await expect(page.locator(".reader-prose")).toBeVisible();

  const comments = page.locator(".story-comments");
  await expect(
    comments.getByRole("heading", { name: /^Comments$/ }),
  ).toBeVisible();
  await expect(comments.getByLabel("Leave a comment")).toBeVisible();
  await expect(comments).not.toContainText(/Anonymous/i);

  const layout = await page.evaluate(() => {
    const controls = document.querySelector(".reader-controls");
    const commentsSection = document.querySelector(".story-comments");
    const prose = document.querySelector(".reader-prose");
    if (!controls || !commentsSection || !prose) {
      return null;
    }
    return {
      commentsAfterControls:
        commentsSection.getBoundingClientRect().top >=
        controls.getBoundingClientRect().bottom,
      commentsInsideProse: prose.contains(commentsSection),
    };
  });
  expect(layout).toEqual({
    commentsAfterControls: true,
    commentsInsideProse: false,
  });

  await comments
    .getByLabel("Leave a comment")
    .fill("read //example.com next");
  await comments.getByRole("button", { name: "Post comment" }).click();
  await expect(comments.getByRole("alert")).toContainText(
    "Comments cannot include links.",
  );
});

test("series comments render and reject links before submission", async ({ page }) => {
  await page.goto("/series");
  const firstSeries = page.locator(".series-card a").first();
  await expect(firstSeries).toBeVisible();
  const seriesHref = await firstSeries.getAttribute("href");
  expect(seriesHref).toContain("/series/");

  await page.goto(seriesHref!);
  const comments = page.locator(".story-comments");
  await expect(
    comments.getByRole("heading", { name: /^Comments$/ }),
  ).toBeVisible();
  await expect(comments.getByLabel("Leave a comment")).toBeVisible();
  await expect(comments).not.toContainText(/Anonymous/i);

  await comments
    .getByLabel("Leave a comment")
    .fill("series notes at example.com");
  await comments.getByRole("button", { name: "Post comment" }).click();
  await expect(comments.getByRole("alert")).toContainText(
    "Comments cannot include links.",
  );
});

test("Admin route is guarded by setup/auth boundary", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.locator("body")).toContainText(
    /Admin setup required|Sign in/i,
  );

  await page.goto("/admin/comments");
  await expect(page.locator("body")).toContainText(
    /Admin setup required|Sign in/i,
  );
});

test("sign-up route is locked to sign-in", async ({ page }) => {
  await page.goto("/sign-up");
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page.locator("body")).toContainText(/Sign in|Admin setup required/i);
  await expect(page.getByRole("link", { name: /sign up/i })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /sign up/i })).toHaveCount(0);
});

test("favicon route does not hit the not-found auth shell", async ({ request }) => {
  const response = await request.get("/favicon.ico");

  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("image/svg+xml");
});

test("mobile reader layout remains readable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.locator(".story-list .story-title-link").first().click();
  await page.locator(".chapter-list a").first().click();
  const prose = page.locator(".reader-prose");
  await expect(prose).toBeVisible();

  const overflow = await page.evaluate(() => {
    const root = document.documentElement;
    return root.scrollWidth - root.clientWidth;
  });
  expect(overflow).toBeLessThanOrEqual(1);

  const fontSize = await prose.evaluate((node) =>
    Number.parseFloat(getComputedStyle(node).fontSize),
  );
  expect(fontSize).toBeGreaterThanOrEqual(16.5);

  const screenshot = await page.screenshot({ fullPage: false });
  expect(screenshot.length).toBeGreaterThan(10_000);
});

test("reader progress tracks prose", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 360 });
  await page.goto("/");
  await page.locator(".story-list .story-title-link").first().click();
  await page.locator(".chapter-list a").first().click();

  const sceneBreaks = page.locator('.scene-break[role="separator"][aria-label="Scene break"]');
  if ((await sceneBreaks.count()) > 0) {
    await expect(sceneBreaks.first()).toBeVisible();
  }

  const progressScale = () =>
    page.locator(".reader-progress-bar").evaluate((node) => {
      const transform = getComputedStyle(node).transform;
      if (transform === "none") return 1;
      return new DOMMatrixReadOnly(transform).a;
    });

  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(progressScale).toBeLessThan(0.1);

  const proseEndScroll = await page.evaluate(() => {
    const prose = document.querySelector<HTMLElement>(".reader-prose");
    if (!prose) return 0;
    const rect = prose.getBoundingClientRect();
    const top = rect.top + window.scrollY;
    const end = Math.max(0, top + rect.height - window.innerHeight);
    window.scrollTo(0, end);
    return end;
  });

  await expect.poll(progressScale).toBeGreaterThan(0.99);

  const pageEndScroll = await page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    return window.scrollY;
  });

  expect(pageEndScroll).toBeGreaterThan(proseEndScroll);
  await expect.poll(progressScale).toBeGreaterThan(0.99);
});
