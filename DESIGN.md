# Design

## Visual Theme

Dark, quiet, and literary. The palette is grey, indigo, dark purple, silver, and black. Surfaces should feel restrained rather than shiny. Avoid neon accents, blue SaaS gradients, large decorative blobs, frosted panels, and oversized rounded cards.

## Color Tokens

- Background: `#09090d`
- Soft background: `#101018`
- Surface: `#15131c`
- Raised surface: `#1d1a27`
- Reader background: `#0d0c12`
- Border: `#312d3d`
- Strong border: `#464053`
- Text: `#e4e0e8`
- Soft text: `#b9b3c2`
- Muted text: `#8d8796`
- Silver: `#d3d0d8`
- Indigo: `#8f93c8`
- Purple: `#6c527a`
- Deep purple: `#2d2038`
- Warning: `#c49a9d`
- Focus: `#b9b2df`

## Typography

Use a clear sans family for UI and a reader-oriented serif for chapter prose.

- UI: `Aptos`, `SF Pro Text`, `Helvetica Neue`, system sans.
- Reader: `Iowan Old Style`, `Palatino Linotype`, `Book Antiqua`, Georgia.
- Body UI: 15px to 16px, tight hierarchy, no decorative all-caps section grammar.
- Reader prose: about 18px to 19px, line-height around 1.78 to 1.82, max width around 720px.

## Layout

The first public screen is an archive view, not a landing page. Use simple top navigation for latest, tags, ongoing, completed, and series. Content grids may use compact cards where cards represent actual stories, series, tags, or chapters. Do not nest cards.

Reader pages use a narrow centered prose column with compact chapter controls, previous and next links, and a sticky progress indicator.

Comments on story hubs and reader pages should sit after the main reading or chapter-selection task. They should use compact timestamps, plain text, and calm spacing. Do not ask for a display name, and do not show an `Anonymous` label.

CMS screens, when built, should be denser and workflow-oriented: lists, forms, tabs, sortable chapter rows, comment moderation rows, and clear empty states.

## Components

- Story cards: title, synopsis, status, update date, tags, warning tags, chapter entry link.
- Series cards: title, summary, published story count.
- Tag cards: tag name, kind, matching story count.
- Cover placeholder: simple dark purple shape, not generated art.
- Reader renderer: paragraph, blockquote, and scene-break blocks.
- Comment threads: story-scoped and chapter-scoped plain-text lists with exact timestamps to the second.
- Comment moderation rows: excerpt, target, status, timestamp, and inline actions for `Reviewed`, `Edit`, `Hide`, `Show`, and `Delete`.
- Controls: 7px to 8px radius, visible focus state, no pill overload.

## Motion

Motion is optional and should not gate content visibility. If used, prefer small state transitions and respect `prefers-reduced-motion`.
