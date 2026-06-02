# UX Product Flow Audit: Public Archive And Admin Workspace

Date: 2026-06-03

## Scope

Audited the full current website as a reader and signed-in author:

- Public archive: home, tags, empty tag, ongoing, completed, series index/detail, story hub, reader, 404/private chapter boundary, nav/footer, keyboard tab order, desktop/tablet/mobile.
- Admin workspace: signed-out guard, signed-in dashboard, stories, story edit, chapter manager, chapter editor, series/tags empty states and create forms, drafts/scheduled queues, responsive admin views, keyboard tab order.
- Source review for write-risk controls that should not be clicked on live author data.

## Environment

- Runtime: reused existing `next dev --webpack` server at `http://localhost:3001`.
- Browser: Playwright Chromium, fresh public context plus user-signed-in persistent admin profile.
- Evidence: `test-results/ux-product-flow-audit-2026-06-03/`.
- Data writes: no successful content writes. Submitted only empty create/save forms to test validation; the blank new-chapter save hit Convex and failed without creating data.
- Auth: user signed in through a headed Playwright browser, then the audit reused that local profile.

## Flows Tested

- Public primary nav and footer nav.
- Public tag/catalog/filter pages, including `Addiction` as an empty warning tag.
- Story hub warning display, start-reading and latest-chapter links.
- Reader previous/next links, chapter jump select, scroll progress, draft/scheduled 404 boundaries.
- Signed-out `/admin` redirect to `/sign-in`.
- Signed-in `/admin` dashboard, story list, chapter list, chapter editor, empty series/tag queues, create forms, responsive admin pages.
- Admin empty-form validation for new story, series, tag, and chapter.
- Admin toolbar buttons on chapter editor without saving.

## Findings

### P1: Published Chapter Controls Can Remove Or Rewrite Live Availability

- What happened: live published chapter `/admin/stories/test/chapters/hello-world` shows enabled `Publish now` and `Schedule` actions.
- Why it matters: source review shows `Publish now` rewrites `publishedAt` and story `latestPublishedAt`, while `Schedule` patches the chapter back to `status: "scheduled"`. A single click can move an already public chapter out of the public reader or reorder "latest" semantics.
- Expected: published chapters should not expose destructive status actions without an explicit state transition, warning, or disabled guard.
- Evidence: `target-chapter-edit-desktop.png`; `src/components/cms/chapter-editor.tsx:328`; `src/components/cms/cms-workspace.tsx:216`; `convex/cms.ts:514`; `convex/cms.ts:634`.
- Scope: confirmed live UI plus source-confirmed mutation risk. Not clicked because it is write-risk.

### P1: Blank New Chapter Save Shows Raw Convex Error

- What happened: `Save draft` on `/admin/stories/test/chapters/new` with blank fields calls Convex and renders a raw server error: `SLUG_REQUIRED: chapter slug is required`.
- Why it matters: the author sees implementation detail instead of field-level guidance; the client also made a write-path mutation call when required fields were empty.
- Expected: title/slug/body validation should run client-side, mark fields invalid, and show plain copy before any mutation.
- Evidence: `admin-targeted-auth-audit.json`; `target-chapter-new-desktop.png`; `src/components/cms/chapter-editor.tsx:105`; `convex/cms.ts:388`.
- Scope: confirmed live.

### P1: Featured Cards Let Readers Bypass Warnings

- What happened: homepage featured cards show genre/trope tags only, then provide `Start reading` directly to the first chapter. Featured sample stories have content warnings, but warning tags are not shown in the featured card.
- Why it matters: a reader can start a warned story from the homepage without seeing the warnings available on the story hub.
- Expected: featured cards with direct chapter links should show content warnings, or route "Start reading" through the story hub when warnings exist.
- Evidence: `home-desktop.png`; `src/components/story-card.tsx:91`; `src/components/story-card.tsx:93`.
- Scope: confirmed live/source.

### P2: Scheduling Time Is Opaque

- What happened: the chapter editor receives scheduled data but the schedule input starts blank; queue/list copy formats schedules as date only.
- Why it matters: an author cannot inspect the exact scheduled time from the editor or queue, and UTC date-only formatting can hide off-by-timezone mistakes.
- Expected: scheduled chapters should show the exact scheduled date and time in the author timezone or a clearly labeled timezone, and the editor should prefill the current schedule.
- Evidence: `src/components/cms/chapter-editor.tsx:69`; `src/lib/format.ts:24`; `src/components/cms/cms-workspace.tsx:479`.
- Scope: source-confirmed risk; no scheduled chapter existed in live data.

### P2: Important Admin Touch Targets Are Too Small

- What happened: the chapter reorder handle is 30x30, editor toolbar buttons are 32-34px high, and several compact action/breadcrumb targets remain under 44px on mobile.
- Why it matters: the chapter manager and editor are touch-heavy admin workflows; small targets are easy to miss, especially the drag handle.
- Expected: primary touch controls should be at least 44px in coarse-pointer/mobile contexts.
- Evidence: `target-story-chapters-mobile.png`; `target-chapter-edit-mobile.png`; `src/app/globals.css:3013`; `src/app/globals.css:2788`.
- Scope: confirmed live and CSS.

### P2: Reader Progress Tracks Page, Not Chapter

- What happened: the progress bar uses full document height, so reader controls/footer contribute to chapter progress.
- Why it matters: the PRD asks for progress through the chapter; the current value reaches 100% only at the page bottom, after prose has ended.
- Expected: progress should measure the reader prose/chapter region, not all page chrome after it.
- Evidence: `reader-first-desktop.png`; `src/components/reader-progress.tsx:14`.
- Scope: source-confirmed, browser scroll probe confirmed full-document behavior.

### P2: Partial Convex Public Data Can Disable Sample Fallback

- What happened: sample fallback only runs when tags, series, and stories are all empty.
- Why it matters: a partially seeded Convex deployment with tags/series but no public stories would show an empty archive and make sample reader URLs 404, even though the fallback is meant to keep the site populated until author content is published.
- Expected: fallback policy should be explicit: either sample content stays until at least one public story exists, or an intentionally empty archive gets a clear setup state.
- Evidence: `src/lib/content.ts:111`; `src/lib/content.ts:220`.
- Scope: source-confirmed risk; not reproduced by mutating Convex data.

### P3: Public Prose Scene Breaks Are Hidden From Assistive Tech

- What happened: scene breaks render as visual dots with `aria-hidden="true"`.
- Why it matters: screen-reader users lose a meaningful prose boundary.
- Expected: scene breaks should expose an accessible separator or label while preserving visual styling.
- Evidence: `src/components/chapter-prose.tsx:22`.
- Scope: source-confirmed accessibility risk.

### P3: Form Errors Are Visual But Not Well Associated

- What happened: story/series/tag validation marks fields `aria-invalid`, but errors are not connected through `aria-describedby`; save/status messages are not live regions.
- Why it matters: screen-reader users may not hear why a field failed or that a save state changed.
- Expected: each error should have an ID, the input should reference it, and mutation/save status should use `role="status"` or `role="alert"` where appropriate.
- Evidence: `admin-targeted-auth-audit.json`; `src/components/cms/story-metadata-form.tsx:162`; `src/components/cms/series-form.tsx:99`; `src/components/cms/tag-form.tsx:115`.
- Scope: confirmed live/source.

### P3: Auth Cold Start Briefly Shows Sign-In Before Dashboard

- What happened: in the signed-in profile, first `/admin` sample landed on `/sign-in?redirect_url=...`; after waiting, the same session reached `/admin` dashboard and token minting returned 200.
- Why it matters: a signed-in author can see a confusing auth flash or stale sign-in shell during local/dev auth hydration.
- Expected: signed-in author sessions should settle directly into the workspace or show a branded loading state.
- Evidence: `admin-focused-auth-check.json`; `admin-focused-auth-desktop.png`.
- Scope: confirmed local dev behavior; production should be rechecked if reported.

## Confirmed Working

- Public pages had no horizontal overflow at 1440, 768, or 390px.
- Draft and scheduled sample chapter URLs returned 404.
- Public `Start reading`, `Latest chapter`, reader jump select, previous, and next navigation work when waiting for URL changes.
- Signed-in admin browse reached dashboard, stories, chapter manager, chapter editor, series, tags, drafts, scheduled queues, and mobile/tablet screenshots.
- Same-origin `POST /api/admin/convex-token` returned 200 in the signed-in profile; token value was not stored.

## Gaps

- Did not click valid `Publish now`, `Schedule`, upload, reorder, or save valid edits because those mutate live author data.
- Did not test production `/admin` with this session.
- Did not run axe or a real screen reader; accessibility findings are DOM/source/manual checks.
- Did not simulate large Convex content volume or partial Convex seed states.

## Recommended Fix Order

1. Guard published chapter publish/schedule transitions.
2. Add client validation and safe error rendering for chapter saves.
3. Show content warnings on featured direct-start cards.
4. Clarify schedule time display and edit state.
5. Fix admin touch targets and form error associations.
6. Scope reader progress to prose and expose scene breaks accessibly.
7. Decide public sample fallback behavior for partial Convex data.
