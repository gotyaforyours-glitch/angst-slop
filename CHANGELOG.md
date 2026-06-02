# Changelog

## Unreleased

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
