# TODO

Source: `PRD.md`; `docs/anonymous-comments.md`; `docs/ux-product-flow-audit-2026-06-02.md`; conversation

## Doing

- [ ] None

## Backlog

### 1. Scaffold Vercel-Ready Next.js App With Design Tokens

- Type: AFK
- Blocked by: None
- User stories covered: public reading foundation, Vercel target, visual direction

#### What to build

Create the Next.js App Router project structure with TypeScript, global styles, layout, and base design tokens for the grey-indigo-dark-purple-silver-black theme. Include placeholder sample content so public pages can be built before Convex is fully wired.

#### Acceptance criteria

- [x] App runs locally with Next.js.
- [x] Global styles define the dark product palette and prose typography.
- [x] Base layout includes public navigation for latest, tags, ongoing, completed, and series.
- [x] Project is ready for Vercel deployment.
- [x] No Supabase, Neon, Vercel Postgres, or Vercel Blob dependencies are introduced.

#### Implementation notes

- Keep the first screen a usable archive view, not a marketing landing page.
- Use restrained dark surfaces and silver text contrast.
- Keep reader typography separate from UI typography.

### 2. Add Convex Project And Core Content Schema

- Type: AFK
- Blocked by: 1. Scaffold Vercel-Ready Next.js App With Design Tokens
- User stories covered: series, stories, chapters, tags, warnings, status, public/private content boundaries

#### What to build

Add Convex to the app and define the core schema for the single-author archive: users, series, stories, chapters, chapter blocks, tag catalog, and optional cover assets.

#### Acceptance criteria

- [x] Convex client and provider are configured.
- [x] Schema supports series containing multiple stories.
- [x] Schema supports stories containing ordered chapters.
- [x] Schema supports genre, trope, and warning tags.
- [x] Chapter metadata is stored separately from chapter content blocks.
- [x] Published public content can be queried independently from drafts.

#### Implementation notes

- Keep chapter blocks small enough to avoid large Convex documents.
- Model only one author, but keep an authenticated author record for access control.
- Include indexes for slug lookup, story status, series membership, and chapter ordering.

### 3. Build Public Discovery And Archive Filters

- Type: AFK
- Blocked by: 2. Add Convex Project And Core Content Schema
- User stories covered: latest updates, featured stories, tags, ongoing stories, completed stories

#### What to build

Build public discovery pages backed by Convex queries. Include latest updates, featured stories, tag browsing, ongoing stories, completed stories, and series entry points.

#### Acceptance criteria

- [x] Homepage shows latest updates and featured stories.
- [x] Readers can browse stories by tag.
- [x] Readers can browse ongoing stories.
- [x] Readers can browse completed stories.
- [x] Readers can reach series pages from discovery.
- [x] Draft and scheduled chapters do not affect public discovery counts or links.

#### Implementation notes

- Use simple filters and clear labels.
- Avoid a heavy search interface in v1.
- Prioritize title, synopsis, tags, and status for discovery.

### 4. Build Series And Story Hub Pages

- Type: AFK
- Blocked by: 2. Add Convex Project And Core Content Schema
- User stories covered: series pages, story hub, synopsis, status, tags, warnings, chapter list, optional cover

#### What to build

Build public series pages and story hub pages. Story hubs show cover or placeholder, synopsis, status, tags, warnings, latest update, and published chapter list.

#### Acceptance criteria

- [x] Series page lists published stories in the series.
- [x] Story hub shows synopsis, ongoing/completed status, tags, and warnings.
- [x] Story hub shows only published chapters.
- [x] Story hub displays uploaded cover art when present.
- [x] Story hub displays dark purple placeholder art when no cover exists.
- [x] Story hub links cleanly to the first published chapter.

#### Implementation notes

- Cover ratio should support common Canva exports.
- Placeholder should be a simple dark purple shape, not a noisy generated graphic.

### 5. Build Distraction-Free Reader

- Type: AFK
- Blocked by: 2. Add Convex Project And Core Content Schema, 4. Build Series And Story Hub Pages
- User stories covered: reading page, readable prose, progress, chapter navigation, sane defaults

#### What to build

Build the chapter reading page with clean rendered prose, sticky progress, previous/next navigation, chapter selector, and stable default typography. Do not add complex reader settings in v1.

#### Acceptance criteria

- [x] Chapter page renders published chapter blocks as prose.
- [x] Chapter page uses serif story text and sans UI.
- [x] Chapter page keeps prose width and line height comfortable.
- [x] Sticky progress indicator updates while scrolling.
- [x] Previous and next chapter links work.
- [x] Chapter selector jumps to another published chapter.
- [x] Draft and scheduled chapters are inaccessible publicly.
- [x] Reading page works on desktop and mobile.

#### Implementation notes

- Include paragraph, blockquote, and scene-break rendering.
- Keep controls compact and predictable.
- The default reader theme should carry the grey-indigo-dark-purple-silver-black direction.

### 6. Integrate Author Authentication

- Type: HITL
- Blocked by: 1. Scaffold Vercel-Ready Next.js App With Design Tokens
- User stories covered: secure CMS, single author

#### What to build

Integrate Clerk with Next.js and Convex so the single author can access the CMS and public readers remain account-free.

#### Acceptance criteria

- [x] Clerk project is configured.
- [x] Required environment variables are documented.
- [x] CMS routes require authenticated author access.
- [x] Public routes do not require login.
- [x] Signed-out public auth controls use one `Login` action.
- [x] Convex functions can identify the authenticated author.
- [x] Non-author users cannot manage content.

#### Implementation notes

- This is HITL because Clerk and Convex deployment credentials must be created outside the codebase.
- Keep the authorization model simple: one author, optional admin role only if needed for future maintenance.
- Keep signup and password recovery available from the Clerk login screen rather than separate public nav actions.
- Production Clerk instance setup remains under deployment prep.

### 7. Build CMS Dashboard Shell

- Type: AFK
- Blocked by: 2. Add Convex Project And Core Content Schema, 6. Integrate Author Authentication
- User stories covered: author dashboard, content management entry point

#### What to build

Build the authenticated dashboard shell with navigation for series, stories, chapters, tags, scheduled content, and drafts.

#### Acceptance criteria

- [x] Dashboard is inaccessible without author authentication.
- [x] Dashboard lists current stories, statuses, and latest update dates.
- [x] Dashboard links to create and edit series.
- [x] Dashboard links to create and edit stories.
- [x] Dashboard links to chapter management for each story.
- [x] Empty states are useful for a new archive.

#### Implementation notes

- Keep CMS UI practical and compact.
- Do not use decorative dashboard widgets that do not support author workflow.

### 8. Build Series And Story Metadata Editor

- Type: AFK
- Blocked by: 7. Build CMS Dashboard Shell
- User stories covered: create/edit series, story metadata, tags, warnings, status, cover art

#### What to build

Build CMS forms for series and story metadata. Include title, slug, synopsis, series assignment, status, featured flag, tags, warnings, and optional cover upload.

#### Acceptance criteria

- [x] Author can create and edit series.
- [x] Author can create and edit stories.
- [x] Author can set story status to draft, ongoing, or completed.
- [x] Author can assign a story to a series.
- [x] Author can add genre, trope, and warning tags.
- [x] Author can upload cover art.
- [x] Author can remove cover art and return to placeholder.
- [x] Slug conflicts are handled clearly.

#### Implementation notes

- Warning tags should feel clear and informational, not decorative.
- Validate required fields before publishing.

### 9. Build TipTap Chapter Editor And Block Serialization

- Type: AFK
- Blocked by: 7. Build CMS Dashboard Shell
- User stories covered: rich text editor, bold, italic, blockquotes, scene breaks, drafts

#### What to build

Build the chapter editor using TipTap. Support drafting, paste handling, bold, italic, blockquotes, and scene-break dividers. Save editor content into normalized chapter blocks.

#### Acceptance criteria

- [x] Author can create a chapter draft.
- [x] Author can edit chapter title and slug.
- [x] Author can write and paste chapter content.
- [x] Bold and italic marks are preserved.
- [x] Blockquotes are preserved.
- [x] Scene-break dividers are preserved.
- [x] Saved content is converted into ordered chapter blocks.
- [x] Reader rendering matches saved formatting.

#### Implementation notes

- TipTap should exist only in the CMS bundle.
- Public reader pages should render stored blocks without loading editor UI.

### 10. Build dnd-kit Chapter Ordering

- Type: AFK
- Blocked by: 7. Build CMS Dashboard Shell
- User stories covered: drag-and-drop chapter ordering, keyboard-accessible ordering

#### What to build

Build sortable chapter ordering in the CMS with dnd-kit. Persist positions through a Convex mutation.

#### Acceptance criteria

- [x] Author can reorder chapters with pointer drag.
- [x] Author can reorder chapters with keyboard controls.
- [x] Reordered positions persist after refresh.
- [x] Public story hub reflects the new published order.
- [x] Draft chapters can be ordered without becoming public.

#### Implementation notes

- Use a mutation that accepts ordered chapter IDs and rewrites positions.
- Optimistic UI is acceptable if rollback is handled clearly.

### 11. Build Publishing Lifecycle And Scheduling

- Type: AFK
- Blocked by: 9. Build TipTap Chapter Editor And Block Serialization
- User stories covered: draft, published, scheduled publishing

#### What to build

Implement chapter status transitions for draft, scheduled, and published. Use Convex scheduled functions for planned publishing.

#### Acceptance criteria

- [x] Draft chapters are hidden from public routes.
- [x] Author can publish a draft immediately.
- [x] Author can schedule a draft for future publication.
- [x] Scheduled chapter remains hidden before its scheduled time.
- [x] Scheduled chapter becomes published at its scheduled time.
- [x] Story updated date changes when a chapter is published.
- [x] Invalid schedule times show clear errors.

#### Implementation notes

- Convex scheduler should own timed publication.
- Avoid relying on Vercel Cron for chapter scheduling.

### 12. Add SEO Metadata And Public Sharing Basics

- Type: AFK
- Blocked by: 3. Build Public Discovery And Archive Filters, 4. Build Series And Story Hub Pages, 5. Build Distraction-Free Reader
- User stories covered: public discovery through search engines, normal URLs and metadata

#### What to build

Add metadata for homepage, series pages, story hubs, and published chapters. Keep content warnings visible on story pages without overloading social metadata.

#### Acceptance criteria

- [x] Public pages have titles and descriptions.
- [x] Story hub metadata includes synopsis summary.
- [x] Published chapters are indexable.
- [x] Draft and scheduled chapters are not indexable.
- [x] Canonical URLs are stable.
- [x] Open Graph image uses cover art or placeholder.

#### Implementation notes

- Keep metadata concise and content-safe.
- Do not add social-comment or rating features.

### 13. Add Verification Coverage

- Type: AFK
- Blocked by: 5. Build Distraction-Free Reader, 9. Build TipTap Chapter Editor And Block Serialization, 10. Build dnd-kit Chapter Ordering, 11. Build Publishing Lifecycle And Scheduling
- User stories covered: content safety, reader reliability, CMS confidence

#### What to build

Add automated checks for content transformations, ordering, public access rules, and primary browser flows.

#### Acceptance criteria

- [x] Tests cover TipTap-to-block serialization.
- [x] Tests cover chapter ordering mutation behavior.
- [x] Tests cover draft/scheduled/published visibility.
- [x] Tests cover scheduled publish transition behavior.
- [x] Playwright checks cover homepage, story hub, reader page, and CMS access guard.
- [x] Mobile viewport reader screenshot is checked for readable layout.

#### Implementation notes

- Test behavior through public and CMS boundaries.
- Avoid tests that depend on visual implementation details beyond core layout/readability checks.

### 14. Prepare Vercel And Convex Deployment

- Type: HITL
- Blocked by: 6. Integrate Author Authentication, 11. Build Publishing Lifecycle And Scheduling, 13. Add Verification Coverage
- User stories covered: Vercel publish target, production readiness

#### What to build

Prepare the app for production deployment on Vercel with Convex and Clerk environment variables documented and verified.

#### Acceptance criteria

- [x] Vercel project is configured.
- [x] Convex deployment is configured.
- [x] Clerk deployment is configured.
- [x] Environment variable checklist is documented.
- [x] Production build succeeds.
- [x] Public homepage works on the deployed URL.
- [x] Public reader page works on the deployed URL.
- [x] CMS login works on the deployed URL.

#### Implementation notes

- This is HITL because external project creation and credentials are required.
- Keep deployment docs explicit about which variables are public and which are server-only.

### 15. Add Admin Responsive Layout Regression Coverage

- Type: AFK
- Blocked by: None
- User stories covered: author dashboard reliability, mobile/tablet CMS usability

#### What to build

Add a focused visual/layout regression check for the protected admin shell using safe fixture data or an authenticated test harness. Cover the dashboard worklist, compact rail, story rows, and sortable chapter rows without mutating Convex data.

#### Acceptance criteria

- [x] Test covers a 768px tablet viewport where story rows previously clipped the `Manage` actions.
- [x] Test covers a 390px mobile viewport with no horizontal overflow.
- [x] Test verifies compact nav links meet a 44px minimum target height.
- [x] Test verifies row metadata labels are visible in compact rows.
- [x] Test verifies sortable chapter status remains visible on compact screens.

#### Implementation notes

- Prefer a Playwright fixture or local mock route that does not require author credentials.
- Keep screenshots in `test-results/`, not committed source.
- Do not submit create, edit, upload, publish, schedule, or reorder mutations in this regression slice.

### 16. Verify And Align The Live Clerk Admin Auth Surface

- Type: HITL
- Blocked by: None
- User stories covered: secure CMS login, single-author workspace access, brand consistency

#### What to build

Use a configured author session to verify the real `/admin` dashboard and align the Clerk sign-in branding with `sorecandy`.

#### Acceptance criteria

- [x] Clerk sign-in uses the current `sorecandy` brand.
- [x] Signed-out `/admin` still redirects to Clerk sign-in.
- [x] Signed-in configured author reaches `/admin` without Convex `AUTHOR_REQUIRED` errors.
- [x] Signed-in configured author can browse dashboard, stories, series, tags, chapter queues, and a chapter editor without functional console errors.
- [x] Desktop and mobile screenshots are captured after the real author-session pass.

#### Implementation notes

- This is HITL because it may require Clerk dashboard branding/configuration and an author browser session.
- Do not print Clerk secrets or auth tokens.
- Treat create/edit/publish/upload/reorder as write-risk unless disposable test content and cleanup are explicit.
- Production signed-out `/admin` redirect was rechecked on 2026-06-02 and returns `307` to `/sign-in?redirect_url=...`.
- Signed-in author dashboard access was confirmed after commit `446d115`; keep the remaining browse-and-screenshot pass HITL.
- 2026-06-03 signed-in browse evidence lives in `test-results/ux-product-flow-audit-2026-06-03/`.

### 17. Guard Published Chapter Status Actions

- Type: AFK
- Blocked by: None
- User stories covered: safe publishing lifecycle, author confidence

#### What to build

Prevent already published chapters from being accidentally re-published or moved back to scheduled from the normal editor panel. Add explicit UI state and mutation guards for allowed transitions.

#### Acceptance criteria

- [x] Published chapters do not show an enabled `Schedule` action unless the author explicitly chooses a republish/reschedule flow.
- [x] `Publish now` is hidden or disabled for already published chapters, or requires an explicit confirmation that explains the timestamp/latest-update effect.
- [x] Convex rejects scheduling a published chapter unless the request uses the new explicit transition.
- [x] Playwright or unit coverage proves published chapter controls cannot silently change public availability.

#### Implementation notes

- Audit source paths: `src/components/cms/chapter-editor.tsx`, `src/components/cms/cms-workspace.tsx`, `convex/cms.ts`.
- Evidence: `docs/ux-product-flow-audit-2026-06-03.md`.

### 18. Add Client-Side Chapter Draft Validation

- Type: AFK
- Blocked by: None
- User stories covered: chapter drafting, author workflow, error recovery

#### What to build

Validate chapter title, slug, and editor content before calling Convex. Render field-level errors with plain copy and keep raw Convex errors out of the main author workflow.

#### Acceptance criteria

- [x] Blank `Save draft` on a new chapter does not call `cms:upsertChapterDraft`.
- [x] Missing title and slug show field-level errors.
- [x] Slug format conflicts and required errors use author-facing copy.
- [x] Error messages are connected with `aria-describedby` or `role="alert"`.
- [x] Test coverage covers blank new-chapter save and invalid slug.

#### Implementation notes

- Current audit reproduced raw `SLUG_REQUIRED` on `/admin/stories/test/chapters/new`.

### 19. Preserve Content Warnings On Featured Direct-Start Cards

- Type: AFK
- Blocked by: None
- User stories covered: informed reader choices, public discovery

#### What to build

Make homepage featured cards show warning tags when a direct chapter link is present, or route warned stories through the story hub before reading.

#### Acceptance criteria

- [x] Featured cards for warned stories expose the same warning labels readers need before clicking `Start reading`.
- [x] Direct `Start reading` remains available only when warning context is visible nearby, or changes to a story-hub action.
- [x] Public Playwright coverage catches warning visibility on the homepage.

#### Implementation notes

- Current `FeaturedCard` renders `story.tags` but not `story.warnings`.

### 20. Clarify Scheduled Chapter Time And Editing State

- Type: AFK
- Blocked by: 17. Guard Published Chapter Status Actions
- User stories covered: scheduled publishing, author confidence

#### What to build

Show exact scheduled date and time in queues and the chapter editor, prefill the schedule input for scheduled chapters, and label the timezone.

#### Acceptance criteria

- [x] Scheduled chapter rows include time, not only date.
- [x] Chapter editor shows current scheduled time for scheduled chapters.
- [x] Timezone is explicit.
- [x] Tests cover formatting and editor prefill for scheduled chapters.

#### Implementation notes

- Current `formatDate()` is date-only UTC; add a scheduling-specific formatter instead of changing every public date.

### 21. Raise Admin Touch Targets And Error Accessibility

- Type: AFK
- Blocked by: None
- User stories covered: mobile CMS usability, keyboard-accessible authoring

#### What to build

Bring important admin controls to mobile-safe target sizes and connect form/editor errors to fields and assistive-tech announcements.

#### Acceptance criteria

- [x] Chapter reorder handle is at least 44x44 on coarse-pointer/mobile layouts.
- [x] Editor toolbar buttons are at least 44x44 on coarse-pointer/mobile layouts.
- [x] Compact row action buttons remain easy to tap without causing horizontal overflow.
- [x] Story, series, tag, and chapter errors use IDs plus `aria-describedby` or alert/status roles.
- [x] Responsive Playwright coverage checks these controls on 390px mobile.

#### Implementation notes

- The 2026-06-03 audit found 30x30 reorder handles and 32-34px editor tools.

### 22. Scope Reader Progress And Scene Break Semantics To Prose

- Type: AFK
- Blocked by: None
- User stories covered: distraction-free reader, accessible reading

#### What to build

Measure reading progress against the chapter/prose region and expose scene breaks to assistive technology without changing the visual dots.

#### Acceptance criteria

- [x] Progress reaches 100% at the end of the chapter prose, not after footer/navigation chrome.
- [x] Reader progress remains correct on mobile.
- [x] Scene breaks are announced as separators or equivalent accessible text.
- [x] Playwright coverage verifies progress behavior and scene-break DOM semantics.

#### Implementation notes

- Current `ReaderProgress` uses `documentElement.scrollHeight`.

### 23. Decide Partial Convex Public Fallback Behavior

- Type: HITL
- Blocked by: None
- User stories covered: public archive reliability, deployment readiness

#### What to build

Choose whether partially seeded Convex deployments should keep sample content until a public story exists or show an intentional empty archive state. Implement the chosen boundary.

#### Acceptance criteria

- [x] Product decision documented: sample fallback policy for tags/series-without-public-stories.
- [x] Public routes behave consistently for empty, partial, and populated Convex archives.
- [x] Tests cover the chosen partial-data behavior.

#### Implementation notes

- Current fallback triggers only when tags, series, and stories are all empty.
- Decision: sample fallback stays active until Convex has at least one public story. Seeded tags or series alone do not disable sample archive or sample reader URLs.

### 24. Split Heavy CMS/Public Queries For Scale

- Type: AFK
- Blocked by: None
- User stories covered: mobile performance, author dashboard reliability

#### What to build

Reduce full-archive/full-dashboard reads on routes that only need metadata, counts, or a single chapter.

#### Acceptance criteria

- [x] Public reader query fetches only the requested chapter blocks plus navigation metadata.
- [x] CMS nav does not duplicate a full dashboard query just to render counts/navigation.
- [x] Dashboard/list routes do not fetch every chapter block unless needed by the editor.
- [x] Tests or query-level checks cover the split data contracts.

#### Implementation notes

- Source audit found public and CMS queries collecting more data than the current route needs.

### 25. Add Comment Data Contract And Public Story Comments

- Type: AFK
- Blocked by: None
- User stories covered: anonymous story comments, instant publish, no reader accounts

#### What to build

Add Convex-backed anonymous comments for published story hubs. A reader can post a plain-text comment on a story without logging in, and the new visible comment appears immediately with only an exact timestamp to the second.

#### Acceptance criteria

- [x] Convex schema supports story-scoped comments with visible, reviewed, hidden, edited, and soft-deleted moderation state.
- [x] Public story hub queries load only visible story comments for the published story.
- [x] Story hub renders comments near the bottom of the page, after the story/chapter context.
- [x] Comment cards show exact created timestamp to the second and no display name or `Anonymous` label.
- [x] Story comment form accepts plain text only and does not require login.
- [x] New valid comments publish instantly and render without a page reload where practical.
- [x] Comment submissions containing links are rejected before storage.
- [x] Tests cover story comment submission, rendering, timestamp formatting, published-only boundaries, and link rejection.

#### Implementation notes

- Treat Convex as the backend of record.
- Keep public reader pages account-free.
- Reject `http://`, `https://`, `www.`, markdown links, bare domains, and email-style link text.
- Store plain text only; do not render submitted HTML or auto-link URLs.

### 26. Extend Anonymous Comments To Chapter Reader Pages

- Type: AFK
- Blocked by: 25. Add Comment Data Contract And Public Story Comments
- User stories covered: anonymous chapter comments, distraction-free reader

#### What to build

Reuse the comment data contract and UI for individual chapter threads. Chapter comments are separate from story comments and live after the chapter navigation, outside the prose region.

#### Acceptance criteria

- [x] Public chapter reader queries load only visible comments for the current published chapter.
- [x] Chapter comments render after previous/next navigation and do not affect reader progress measurement.
- [x] Story comments and chapter comments remain separate threads.
- [x] Comment form behavior matches story comments: no login, no display name, timestamp-only display, link rejection.
- [x] Tests cover chapter comment submission, separate story/chapter threads, and reader progress staying scoped to prose.

#### Implementation notes

- Keep TipTap/editor code out of the public comment surface.
- Keep the comments section visually quiet so it does not compete with prose.

### 27. Build Admin Comment Moderation Queue

- Type: AFK
- Blocked by: 25. Add Comment Data Contract And Public Story Comments, 26. Extend Anonymous Comments To Chapter Reader Pages
- User stories covered: admin comment moderation, recoverable moderation workflow

#### What to build

Add `/admin/comments` as the central moderation workspace. The author can triage unreviewed comments, edit text, hide/show comments, and soft-delete comments without losing audit context.

#### Acceptance criteria

- [x] `/admin/comments` is available only to the configured author.
- [x] Admin navigation includes `Comments` with an unreviewed count badge.
- [x] Moderation filters include `Needs review`, `Visible`, `Hidden`, and `Deleted`.
- [x] Rows show comment excerpt, target story/chapter, status, created timestamp, and moderation timestamp where relevant.
- [x] `Reviewed` marks a visible unreviewed comment as checked without changing public visibility.
- [x] `Edit` updates comment text, records `editedAt`, and shows the edited state in admin.
- [x] `Hide` removes a comment from public display without deleting it.
- [x] `Show` restores a hidden comment to public display.
- [x] `Delete` performs a soft delete and removes the comment from public display.
- [x] Tests cover each moderation action and the public visibility effect.

#### Implementation notes

- Use existing CMS vocabulary: `cms-rows`, `cms-btn`, `CmsStatus`, `CmsEmpty`, and route-driven `CmsWorkspace` views.
- Label the triage action `Reviewed`, not `Review`.
- Keep permanent purge out of v1 unless requested later.

### 28. Harden Anonymous Comment Spam Controls

- Type: AFK
- Blocked by: 25. Add Comment Data Contract And Public Story Comments, 26. Extend Anonymous Comments To Chapter Reader Pages
- User stories covered: spam resistance, public comment reliability

#### What to build

Add low-friction spam controls that keep anonymous commenting open while rejecting obvious abuse. Avoid CAPTCHA at launch.

#### Acceptance criteria

- [ ] Hidden honeypot submissions are rejected.
- [ ] Submissions sent too quickly after form render are rejected.
- [ ] Per-source and per-target cooldowns are enforced with a hashed source identifier, not raw IP storage.
- [ ] Duplicate comments on the same story or chapter are rejected.
- [ ] Comment body length is capped between 1,000 and 2,000 characters.
- [ ] Repeated-character and repeated-word spam patterns are rejected.
- [ ] Control characters and suspicious invisible Unicode are stripped or rejected before storage.
- [ ] Repeated rejected attempts from the same hashed source trigger an auto-hide or block cooldown.
- [ ] Tests cover each guardrail without relying on external services.

#### Implementation notes

- Use exact request headers only when needed and do not log raw IPs or broad request data.
- CAPTCHA remains a later progressive challenge only if abuse gets past these controls.
