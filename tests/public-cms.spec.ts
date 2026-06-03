import { expect, test } from "@playwright/test";

test("public homepage, story hub, and reader load", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: /Unchi Literary archive/i })).toBeVisible();
  const loginButton = page.getByRole("button", { name: /^Login$/i });
  if ((await loginButton.count()) > 0) {
    await expect(loginButton).toBeVisible();
    await expect(page.getByRole("button", { name: /^Sign in$/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Sign up$/i })).toHaveCount(0);
  }
  await expect(
    page.getByRole("heading", { name: /Small poop that writes/i }),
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
