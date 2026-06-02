import { expect, test, type Page } from "@playwright/test";
import path from "node:path";

const cssPath = path.join(process.cwd(), "src/app/globals.css");

async function loadAdminFixture(page: Page) {
  await page.setContent(`<!doctype html>
    <html lang="en">
      <body>
        <div class="cms-shell">
          <aside class="cms-rail">
            <div class="cms-rail-head">
              <a class="cms-brand" href="#">
                <span class="cms-brand-text">
                  <span class="cms-brand-name">Unchi</span>
                  <span class="cms-brand-tag">Author workspace</span>
                </span>
              </a>
            </div>
            <nav class="cms-nav" aria-label="Author workspace">
              <div role="group" aria-label="Content">
                <p class="cms-nav-group">Content</p>
                <a class="cms-nav-link is-active" href="#">
                  <span class="cms-nav-label">Dashboard</span>
                </a>
                <a class="cms-nav-link" href="#">
                  <span class="cms-nav-label">Stories</span>
                </a>
                <a class="cms-nav-link" href="#">
                  <span class="cms-nav-label">Chapters</span>
                </a>
              </div>
            </nav>
          </aside>
          <main class="cms-main">
            <div class="cms-content">
              <div class="cms-rows cms-rows--stories" data-testid="story-list">
                <div class="cms-rows__head">
                  <span>Story</span>
                  <span>Chapters</span>
                  <span>Status</span>
                  <span>Updated</span>
                  <span class="cms-rowhead-end">Manage</span>
                </div>
                <div class="cms-rows__row" data-testid="story-row">
                  <div class="cms-c-title">
                    <a class="cms-c-titlelink" href="#">
                      All the Rooms Stay Cold
                    </a>
                    <div class="cms-c-sub">
                      <span>Featured</span>
                    </div>
                  </div>
                  <div class="cms-c-counts" data-cell="Chapters">
                    <span><b>2</b> published</span>
                    <span>1 draft</span>
                    <span>1 scheduled</span>
                  </div>
                  <span class="cms-status is-ongoing" data-cell="Status">
                    <span class="cms-status-dot" aria-hidden="true"></span>
                    <span class="cms-status-text">Ongoing</span>
                  </span>
                  <span class="cms-c-muted" data-cell="Updated">
                    Jun 2, 2026
                  </span>
                  <div class="cms-c-actions" data-testid="manage-actions">
                    <a class="cms-btn is-ghost is-sm" href="#">Chapters</a>
                    <a class="cms-btn is-sm" href="#">Edit</a>
                  </div>
                </div>
              </div>

              <ol class="cms-sortable" data-testid="chapter-sort-list">
                <li class="cms-sort-row" data-testid="sort-row">
                  <button
                    type="button"
                    class="cms-drag-handle"
                    aria-label="Reorder The Kitchen Light"
                  >
                    =
                  </button>
                  <span class="cms-sort-pos" aria-hidden="true">1</span>
                  <div class="cms-sort-body">
                    <a class="cms-sort-title" href="#">The Kitchen Light</a>
                    <div class="cms-sort-sub">
                      <span>1,240 words</span>
                      <span class="meta-sep" aria-hidden="true">/</span>
                      <span>Scheduled Jun 3, 2026</span>
                    </div>
                  </div>
                  <span
                    class="cms-status is-scheduled"
                    data-cell="Status"
                    data-testid="sort-status"
                  >
                    <span class="cms-status-dot" aria-hidden="true"></span>
                    <span class="cms-status-text">Scheduled</span>
                  </span>
                  <div class="cms-sort-actions">
                    <a class="cms-btn is-ghost is-sm" href="#">Edit</a>
                  </div>
                </li>
              </ol>
            </div>
          </main>
        </div>
      </body>
    </html>`);
  await page.addStyleTag({ path: cssPath });
}

async function horizontalOverflow(page: Page) {
  return page.evaluate(() => {
    const root = document.documentElement;
    return root.scrollWidth - root.clientWidth;
  });
}

async function beforeContent(page: Page, selector: string) {
  return page.locator(selector).evaluate((node) =>
    getComputedStyle(node, "::before").content.replace(/^"|"$/g, ""),
  );
}

test("admin story rows collapse before tablet actions clip", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 900 });
  await loadAdminFixture(page);

  const row = page.getByTestId("story-row");
  const actions = page.getByTestId("manage-actions");
  await expect(row).toBeVisible();
  await expect(actions).toBeVisible();

  const gridColumns = await row.evaluate(
    (node) => getComputedStyle(node).gridTemplateColumns,
  );
  expect(gridColumns.trim().split(/\s+/)).toHaveLength(1);
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1);

  const actionsFit = await actions.evaluate((node) => {
    const actionBox = node.getBoundingClientRect();
    const rowBox = node.closest(".cms-rows__row")!.getBoundingClientRect();
    return actionBox.right <= rowBox.right + 1;
  });
  expect(actionsFit).toBe(true);
});

test("admin compact layout keeps labels, touch targets, and chapter status", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await loadAdminFixture(page);

  const navBox = await page.locator(".cms-nav-link").first().boundingBox();
  expect(navBox?.height).toBeGreaterThanOrEqual(44);
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1);

  await expect(page.locator(".cms-c-counts")).toBeVisible();
  await expect(page.locator(".cms-rows__row > .cms-status")).toBeVisible();
  await expect(page.locator(".cms-c-muted")).toBeVisible();
  expect(await beforeContent(page, ".cms-c-counts")).toBe("Chapters");
  expect(await beforeContent(page, ".cms-rows__row > .cms-status")).toBe(
    "Status",
  );
  expect(await beforeContent(page, ".cms-c-muted")).toBe("Updated");

  const sortStatus = page.getByTestId("sort-status");
  await expect(sortStatus).toBeVisible();
  expect(await beforeContent(page, "[data-testid='sort-status']")).toBe(
    "Status",
  );
});
