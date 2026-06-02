import { expect, test } from "@playwright/test";

const clerkConfigured = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY,
);

test("public homepage, story hub, and reader load", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: /Angst Slop Literary archive/i })).toBeVisible();
  if (clerkConfigured) {
    await expect(page.getByRole("button", { name: /^Sign in$/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Sign up$/i })).toBeVisible();
  }
  await expect(
    page.getByRole("heading", { name: /quiet kinds of damage/i }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /All the Rooms Stay Cold/i }).first()).toBeVisible();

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
