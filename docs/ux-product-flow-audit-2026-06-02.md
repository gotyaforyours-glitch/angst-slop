# UX Product Flow Audit: Admin Workspace

Date: 2026-06-02

## Scope

Audited `/admin` for the single-author CMS: signed-out auth boundary, admin dashboard/list layout, responsive rail, row worklists, chapter sorting states, forms, and visual consistency against `PRODUCT.md` and `DESIGN.md`.

## Environment

- Local runtime: reused existing dev server at `http://localhost:3100`.
- Attempted start command: `npx next dev --webpack -p 3001`; Next reported the same repo already running at `http://localhost:3100`.
- Browser checks: Playwright Chromium.
- Evidence folder: `test-results/ux-admin-audit-2026-06-02/` (ignored by git).
- Data writes: none. Form submit, publish, schedule, upload, and reorder mutations were not submitted.

## Flows Tested

- Signed-out `/admin` redirect to `/sign-in`.
- Clerk sign-in surface at desktop and mobile widths.
- Protected admin dashboard, row lists, rail, and compact states through a CSS fixture using the app's loaded stylesheet, because Playwright did not have an author session.
- Source review for dashboard, stories, series, tags, chapter queues, story form, series form, tag form, chapter editor, and sortable chapters.
- Viewports: 1440x980, 768x900, 390x844.
- Keyboard/accessibility static review for row labels, visible status, target sizing, form labels, and focus styles.

## Findings

### Fixed In This Pass

- P1: tablet row clipping at 768px.
  - Observed: story rows stayed in desktop grid mode while the mobile rail was already active. The `Manage` column clipped inside `.cms-rows`.
  - Fix: row-list collapse now starts at 840px, before the desktop columns become unsafe.
  - Evidence: `fixture-dashboard-tablet-before.png`, `fixture-dashboard-tablet-after2.png`.

- P2: compact story rows read as loose fragments.
  - Observed: counts, status, and dates stacked without field labels; status floated right, making rows feel unlike the desktop worklist.
  - Fix: row cells now expose compact labels (`Chapters`, `Status`, `Updated`, etc.) through `data-cell`, and status uses explicit dot/text children.
  - Evidence: `fixture-dashboard-mobile-before.png`, `fixture-dashboard-mobile-after2.png`.

- P2: compact nav targets were 34px in viewport-only mobile checks.
  - Observed: Playwright narrow viewport measured `.cms-nav-link` at 34px high unless pointer coarse media matched.
  - Fix: admin rail links are 44px high at the compact rail breakpoint.

- P2: sortable chapter rows hid status on compact screens.
  - Observed: source CSS hid `.cms-sort-row > .cms-status` below 720px, so draft/scheduled/published state disappeared from the chapter ordering workflow.
  - Fix: sortable status remains visible as a compact labeled row.

- P3: long slug prefixes could squeeze slug inputs.
  - Observed: chapter slug prefixes include the story slug and could consume too much horizontal space.
  - Fix: slug prefixes now truncate within a bounded width.

### Remaining Follow-Ups

- P1 HITL: signed-in author session still needs live verification.
  - Observed: signed-out `/admin` redirects cleanly. The dev log also showed a signed-in browser session hitting `AUTHOR_REQUIRED`, meaning that session was not the configured author for Convex.
  - Expected: signed-in configured author reaches the dashboard with no Convex `AUTHOR_REQUIRED` errors.
  - Gap: Playwright did not have a configured author session, so protected create/edit/reorder flows were not submitted.

- P2 HITL: Clerk sign-in copy still says `Sign in to Angst Slop`.
  - Observed: public and admin brand is now `sorecandy`, but Clerk's sign-in card still uses the older app name.
  - Expected: the auth surface should say `sorecandy` or another current workspace name.
  - Likely source: Clerk application/dashboard branding rather than local CSS.

### Follow-Up Closed After Audit

- Added Playwright regression coverage for the compact admin row layout at 768px and 390px, including no page-level horizontal overflow, 44px compact rail targets, row metadata labels, and visible sortable chapter status.
- Added local Clerk component localization at the app provider boundary so the sign-in/sign-up title copy uses `sorecandy` instead of the stale Clerk application name.
- Rechecked production signed-out `/admin`; it returns `307` to `/sign-in?redirect_url=...`.
- The signed-in author dashboard access blocker was resolved separately after commit `446d115`; `docs/admin-auth-debugging.md` keeps the auth timeline and production evidence.

## Verification

- `npm run lint`: passed.
- `npm run typecheck`: passed.
- `npm run test`: 21 tests passed.
- `npm run test:e2e`: 4 tests passed.
- Visual probes: no horizontal overflow at 768px or 390px after the responsive fix.

## Cleanup

- Did not stop the pre-existing dev server at `http://localhost:3100`.
- Playwright-managed e2e server on `3210` exited after the test run.
- No backend data created.
