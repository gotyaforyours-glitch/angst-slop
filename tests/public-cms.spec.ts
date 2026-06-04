import { expect, test } from "@playwright/test";

test("public homepage, story hub, and reader load", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("link", { name: /sorecandy Literary archive/i }),
  ).toBeVisible();
  const loginButton = page.getByRole("button", { name: /^Login$/i });
  if ((await loginButton.count()) > 0) {
    await expect(loginButton).toBeVisible();
    await expect(page.getByRole("button", { name: /^Sign in$/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Sign up$/i })).toHaveCount(0);
  }
  await expect(
    page.getByRole("heading", { name: /Stories for the ache that stayed/i }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /All the Rooms Stay Cold/i }).first()).toBeVisible();

  const featured = page
    .locator(".featured-card")
    .filter({ has: page.getByRole("link", { name: /All the Rooms Stay Cold/i }) })
    .first();
  await expect(featured.getByRole("link", { name: "Grief" })).toBeVisible();
  await expect(featured.getByRole("link", { name: "Family conflict" })).toBeVisible();
  await expect(featured.getByRole("link", { name: /Start reading/i })).toBeVisible();

  await page.goto("/stories/all-the-rooms-stay-cold");
  await expect(page.getByRole("heading", { name: /All the Rooms Stay Cold/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /The Kitchen Light/i })).toBeVisible();

  await page.goto("/stories/all-the-rooms-stay-cold/chapters/the-kitchen-light");
  await expect(page.getByRole("heading", { name: /The Kitchen Light/i })).toBeVisible();
  await expect(page.locator(".reader-prose")).toContainText("The kitchen light");
});

test("Admin route is guarded by setup/auth boundary", async ({ page }) => {
  await page.goto("/admin");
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
  await page.goto("/stories/all-the-rooms-stay-cold/chapters/the-kitchen-light");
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

test("reader progress tracks prose and scene breaks are announced", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 360 });
  await page.goto("/stories/all-the-rooms-stay-cold/chapters/the-kitchen-light");

  await expect(
    page.locator('.scene-break[role="separator"][aria-label="Scene break"]'),
  ).toHaveCount(1);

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
