# Design

## Visual Theme

Haunted Letterbox: a dark literary archive that feels like preserved letters, old wounds, salt air, and sweetness sharp enough to hurt. The public archive should feel intimate, romantic, wounded, and organized without becoming theatrical goth styling or a generic story feed.

Surfaces use dark violet-black, old-paper rules, dried-rose accents, and subtle grid/grain texture. Keep decoration atmospheric, not busy. Avoid neon accents, blue SaaS gradients, glassmorphism, bright candy colors, rainbow tag palettes, and fake archive content.

## Color Tokens

- Void: `#08070c`
- Night: `#0f0c16`
- Bruise: `#21172d`
- Plum: `#33213e`
- Violet: `#8d6fa3`
- Lavender: `#c7b5d8`
- Bone: `#efe8ef`
- Smoke: `#aaa1af`
- Ash: `#746b79`
- Paper: `#d8c7aa`
- Rose: `#b86d86`
- Berry: `#6f3049`
- Line: `rgba(216, 199, 170, 0.18)`
- Strong line: `rgba(216, 199, 170, 0.34)`
- Focus: `#f1dfc4`

## Typography

Use typography as the main emotional device.

- Display and reader: `Cormorant Garamond` with the Vietnamese subset loaded, then the prior serif fallback stack.
- UI: `Space Grotesk` with the Vietnamese subset loaded, then the prior system sans fallback stack.
- Metadata: `IBM Plex Mono` with the Vietnamese subset loaded, then system mono.
- Page and story titles should be serif and literary, but not oversized enough to crowd browsing.
- Body UI remains readable at 15px to 16px.
- Reader prose uses a narrow measure, about 18.5px to 22px responsive size, and generous line height.
- Metadata labels may use small uppercase mono when they act like archive labels.

## Layout

The first public screen is still an archive view, not a marketing landing page, but it should stage the approved tagline strongly:

`Stories for the ache that stayed.`

Homepage order:

- Header and nav.
- Hero with direct `Start reading` and `Browse by ache` actions.
- Featured story or stories as archive objects with chapter ledgers.
- Browse by wound cards for status, tags, series, and all tags.
- Latest updates list.

Use simple top navigation for latest, tags, ongoing, completed, and series. Content grids may use cards where cards represent actual stories, series, tags, or chapters. Do not nest cards.

Story detail pages should feel like opening a preserved artifact: strong serif title, clear metadata, visible tags and warnings, direct start action, and a scan-friendly chapter list.

Reader pages use a narrow centered prose column with compact chapter controls, previous and next links, a jump-to-chapter selector, and a sticky progress indicator measured against the prose region.

Comments on story hubs and reader pages should sit after the main reading or chapter-selection task. They should use compact timestamps, plain text, and calm spacing. Do not ask for a display name, and do not show an `Anonymous` label.

CMS screens, when built, should be denser and workflow-oriented: lists, forms, tabs, sortable chapter rows, comment moderation rows, and clear empty states.

## Components

- Story cards: title, synopsis, status, update date, tags, warning tags, chapter entry link.
- Featured story cards: large archive-object body plus chapter ledger.
- Browse cards: status/tag/index label, title, short emotional copy, count.
- Series cards: title, summary, published story count.
- Tag cards: tag name, kind, matching story count.
- Cover placeholder: simple dark violet page/folder shape, not generated art.
- Reader renderer: paragraph, blockquote, and scene-break blocks.
- Comment threads: story-scoped and chapter-scoped plain-text lists with exact timestamps to the second.
- Comment moderation rows: excerpt, target, status, timestamp, and inline actions for `Reviewed`, `Edit`, `Hide`, `Show`, and `Delete`.
- Controls: visible focus state, comfortable hit targets, calm old-paper/transparent button treatments.

## Motion

Motion is optional and should not gate content visibility. If used, prefer small state transitions and page-load reveals that respect `prefers-reduced-motion`.
