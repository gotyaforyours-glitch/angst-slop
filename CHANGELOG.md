# Changelog

## Unreleased

- Renamed the public brand to Unchi and revised the homepage masthead copy for its adult angst erotica premise.
- Pointed default public metadata URLs at `unchi.pattysunfish.cc`.
- Scaffolded the Vercel-ready Next.js archive foundation with shared sample content.
- Built the public archive: homepage with a masthead, featured stories, and a latest-updates index.
- Added discovery routes: tag catalog grouped by genre, trope, and content warning; per-tag pages; ongoing and completed filters; a series index; and per-series pages.
- Added story hub pages with a folded-page cover placeholder, synopsis, status, tags, content warnings with notes, length and chapter metadata, and a published-only chapter list.
- Added a distraction-free reader with serif prose (paragraph, blockquote, and scene-break rendering), a sticky reading-progress bar, previous/next links, and a jump-to-chapter selector.
- Enforced the published-only boundary on every public route: draft and scheduled chapters, and unknown story/chapter/tag/series slugs, return 404 and never appear in counts, links, or the reader.
- Added empty states for unused tags and filters, a styled 404 page, active-state site navigation, and a colophon footer.
- Reworked the design system in `globals.css`: serif display + system sans pairing, restrained dark palette, spacing scale, responsive 3-column hub, and reduced-motion support.
- Added Convex public queries for archive discovery and reader routes, with the local sample content retained only as a no-deployment fallback.
- Switched public pages and shared story components to an async content data boundary so published-only filtering is enforced before rendering.
- Disabled Next.js typed routes (`next.config.ts`) so runtime-resolved slugs do not require route casts.
- Added canonical URLs, Open Graph/Twitter metadata, and a generated default social image for public archive pages, with story cover art used for story and chapter previews when available.
- Added the private CMS workspace shell with author-only Clerk/Convex guards, live dashboard lists, series/story/tag forms, cover uploads, and empty states.
- Added TipTap chapter drafting with normalized block serialization, bold/italic span preservation, blockquotes, scene breaks, public reader span rendering, and dnd-kit chapter ordering.
- Added Convex CMS mutations for slug conflict handling, cover storage, draft saves, chapter reordering, publish-now, and scheduler-owned future publication.
- Added Vitest and Playwright coverage for serialization, ordering, visibility, scheduled publish behavior, public reader flows, CMS setup guard, and mobile reader layout.
- Renamed the private workspace route from `/cms` to `/admin`.
- Added deployment setup documentation, expanded auth environment examples, and unit coverage for CMS setup detection.
- Initialized Clerk with the project app, added sign-in/sign-up routes and public auth controls, and preserved the account-free public archive while guarding `/admin`.
- Simplified the public auth controls to a single `Login` action for the one-author setup while leaving signup and recovery inside Clerk's login flow.
- Switched the public `Login` control to the archive's serif display type.
- Configured the Vercel project link and added source-controlled Vercel build settings for Convex-backed production builds.
- Provisioned Convex dev and production deployments, deployed the production schema/functions, and added the Convex production deploy key to Vercel.
- Connected the GitHub repository to Vercel so pushes to `main` trigger production deployments.
- Added Clerk environment values and the author allowlist for live auth setup.
- Blocked Clerk development-mode auth on Vercel Production so `/admin` shows a stable setup gate instead of a broken sign-in surface.
- Kept the public `Login` control visible when Clerk production auth is not ready by routing it to the admin setup gate.
- Added an empty-Convex fallback so the deployed archive keeps public sample stories and reader pages available until author content is published.
- Deployed Clerk production auth on `pattysunfish.cc`, updated Vercel and Convex production env values, and verified `/admin` redirects to production Clerk sign-in on `unchi.pattysunfish.cc`.
- Added an explicit signed-in `Workspace` link and made public `Login` return to `/admin`.
- Moved signed-in `Workspace` access into Clerk's user menu so the public header keeps only the account avatar.
- Added the Clerk subject ID to the production author allowlist so Convex CMS queries authorize the signed-in author after `/admin` renders.
- Fixed the admin server guard so the configured author ID and author email are both accepted when both are present.
- Fixed the favicon/not-found path so missing assets no longer render Clerk auth controls outside Clerk middleware and trip the global error shell.
