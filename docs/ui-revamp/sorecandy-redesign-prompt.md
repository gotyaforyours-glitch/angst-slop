# sorecandy Redesign Direction Prompt

Use this as a direct prompt/instruction file for an AI coding/design bot working on the sorecandy website.

---

## Task

Redesign and elevate the existing `sorecandy` literary archive website without changing its core content model or breaking current browsing behavior.

The current website works functionally, but it needs stronger visual identity, clearer hierarchy, and easier browsing. Preserve the melancholic literary tone while making the interface feel more polished, intentional, and on-brand.

The target direction is:

> **Haunted Letterbox** — a dark literary archive of unsent letters, fractured romance, old wounds, salt air, ghosts, and sweetness sharp enough to hurt.

The site should feel like opening a drawer full of preserved letters: intimate, dark, romantic, wounded, organized, readable.

---

## Current brand thesis

`sorecandy` is not a generic story archive. It is a digital archive for beautiful unfinished ache.

Core mood:

- melancholic
- literary
- intimate
- romantic but restrained
- dark violet / bruised black
- old letters / preserved fragments
- salt air, ghosts, old wounds, sweetness with teeth

Do **not** make it look like a generic SaaS site, blog template, anime fanfic site, or corporate publishing platform.

---

## Primary goals

1. Make the site more visually appealing and emotionally on-brand.
2. Make the archive easier to understand at a glance.
3. Improve browsing clarity: latest, tags, completed, ongoing, series, chapters.
4. Make story pages feel like literary artifacts, not database entries.
5. Make chapter reading pages quieter, more intimate, and more readable.
6. Keep the site lightweight, responsive, accessible, and maintainable.

---

## Visual direction

### Palette

Use a restrained dark literary palette.

Recommended tokens:

```css
--void: #08070c;          /* near-black background */
--night: #0f0c16;         /* main dark surface */
--bruise: #21172d;        /* dark violet */
--plum: #33213e;          /* raised violet surface */
--violet: #8d6fa3;        /* muted lavender accent */
--lavender: #c7b5d8;      /* secondary text */
--bone: #efe8ef;          /* primary text */
--smoke: #aaa1af;         /* muted text */
--ash: #746b79;           /* metadata text */
--paper: #d8c7aa;         /* old-paper accent */
--rose: #b86d86;          /* soft wound accent */
--berry: #6f3049;         /* dried rose / seal accent */
--line: rgba(216, 199, 170, 0.18);
--line-strong: rgba(216, 199, 170, 0.34);
```

Use dark violet-black as the default environment. Use bone/off-white for primary text. Use old-paper and dried rose accents sparingly.

Avoid:

- bright candy colors
- neon gradients
- generic glassmorphism
- pure white backgrounds
- rainbow tag palettes
- overdecorated illustrations

### Typography

Use typography as the main emotional device.

Recommended:

- Display/story titles: romantic literary serif such as `Cormorant Garamond`, `Playfair Display`, `EB Garamond`, or equivalent.
- UI/body/navigation: clean sans such as `Space Grotesk`, `Inter`, or system sans.
- Metadata/tags/chapter numbers: small monospace such as `IBM Plex Mono`, `JetBrains Mono`, or system mono.

Rules:

- Large page titles should be serif, elegant, and slightly dramatic.
- Body text must remain readable.
- Metadata should be small, clear, and archive-like.
- Do not overuse decorative fonts.

---

## Homepage redesign

The homepage should immediately communicate what sorecandy is and where to start.

Recommended structure:

```md
Header / nav
Hero
Featured story
Browse by ache / archive routes
Latest updates
Footer
```

### Hero

Current tagline is strong. Keep and stage it better.

Suggested hero copy:

```md
Stories for the ache that stayed.

A home for melancholic light novels, unsent letters, fractured romance,
salt air, old wounds, and sweetness sharp enough to hurt.
```

Add clear actions:

```md
[Start reading] [Browse by ache]
```

Add archive stats, but make them poetic and clear:

```md
1 story preserved
3 letters published
last ache archived 4 June 2026
```

### Featured story section

Feature `flowers for a ghost` as the obvious starting point.

Suggested card content:

```md
flowers for a ghost
Completed · 3 published chapters · 576 words

Handwritten letters throughout the years that were never sent,
yet the ink keeps on spilling.

Tags: Letters / First love
[Start reading] [View chapters]
```

The card should feel like an archive object: letter, folder, preserved document, sealed envelope, or ghostly manuscript.

### Browse section

Make browsing emotionally legible, not just administratively legible.

Suggested heading:

```md
Read by wound.
```

Suggested browse cards:

```md
Completed
Finished pieces, sealed but not necessarily healed.

Letters
Things written because silence had nowhere else to go.

First love
The old weather. The bruise that learned your name first.

All tags
A clean taxonomy for future ghosts, fragments, salt air, and ache.
```

Keep standard routes like Latest, Tags, Ongoing, Completed, Series, but make the labels and surrounding copy feel on-brand.

---

## Story detail page redesign

The story detail page should feel like opening a preserved artifact.

Required improvements:

1. Stronger title hierarchy.
2. Clear metadata: status, chapters, length, updated date.
3. Tags visible and easy to click.
4. Chapter list easy to scan.
5. Obvious `Start reading` action.

Recommended chapter list treatment:

```md
01    may, 2020.
      213 words · the first almost-message

02    august, 2025.
      127 words · another year, another bruise

03    april, 2026.
      236 words · latest letter
```

If chapter summaries do not exist in data, do not invent permanent summaries unless the owner approves. Use only date, chapter number, title, word count, and update date if needed.

---

## Chapter reading page redesign

This is the most important reading experience.

The chapter page should feel intimate and quiet, like reading a letter found in a drawer.

Requirements:

- Narrower reading column.
- Comfortable line-height.
- Serif text is acceptable for literary feel, but readability comes first.
- Reduce interface noise around the prose.
- Keep chapter navigation clear but quiet.
- Preserve previous/next chapter navigation.
- Preserve jump-to-chapter if already implemented.
- Make mobile reading comfortable.

Suggested layout:

```md
[Back to flowers for a ghost]

may, 2020.
Chapter 1 of 3 · 1 min read · 4 June 2026

hey.

it's been almost two years...

---
Previous / Next
Jump to chapter
```

Possible visual treatments:

- subtle paper/grid texture
- old-paper accent rules
- small monospace metadata
- serif chapter title
- restrained letter-like spacing

Avoid making the prose look like a busy card or dashboard.

---

## Navigation and information architecture

Keep navigation simple:

```md
Latest
Tags
Ongoing
Completed
Series
```

Optionally add one strong CTA:

```md
Start reading
```

UX priorities:

1. New visitor understands what the site is within 5 seconds.
2. New visitor knows where to start.
3. Reader can move between story page and chapters easily.
4. Tags and status pages are understandable.
5. Site remains usable with only one story and scales gracefully when more are added.

---

## Component guidance

### Cards

Cards should have:

- dark violet/black surface
- thin old-paper border
- subtle hover state
- rounded corners, but not overly bubbly
- clear title, description, metadata, tags

Avoid generic icon cards.

### Tags

Tags should look like archive labels:

- small uppercase monospace
- pill or small capsule
- muted paper/violet border
- good contrast

### Buttons

Buttons should be simple:

- primary: old-paper/bone filled button on dark background
- secondary: transparent/dark button with thin old-paper border
- hover: slight lift or border brightening

Do not use aggressive animations.

### Texture

Use subtle texture only:

- faint grain
- faint grid/paper lines
- soft radial violet/rose glow

Texture should add atmosphere, not reduce readability.

Respect `prefers-reduced-motion` if adding motion.

---

## Accessibility / technical requirements

- Preserve existing content and URLs unless intentionally refactoring routing.
- Do not break existing archive routes.
- Ensure mobile responsiveness.
- Ensure text contrast is readable.
- All interactive elements should have visible focus states.
- Hit targets should be comfortable on mobile.
- Avoid layout shifts.
- Keep performance lightweight.
- Do not add unnecessary dependencies.
- Do not invent fake stories, fake stats, or fake archive content.

---

## Suggested implementation plan

1. Inspect current project structure and styling system.
2. Identify layout components: header, footer, homepage, story card, story detail page, chapter page, tag/status listing pages.
3. Define design tokens in the existing CSS/style system.
4. Update global background, typography, colors, and spacing.
5. Redesign homepage hero and featured story card.
6. Redesign archive browse cards/routes.
7. Redesign story detail page chapter list.
8. Redesign chapter reading layout.
9. Test desktop and mobile.
10. Check routes:
    - homepage
    - story detail
    - chapter 1
    - chapter 2
    - chapter 3
    - tags
    - completed
    - ongoing
    - series
11. Verify no console errors and no broken links.

---

## Reference mockup

A standalone mockup exists at:

```text
/Users/macbook/Documents/Unchi Vault/04 Ideas/sorecandy-haunted-letterbox-mockup.html
```

Use it as directional reference, not mandatory production code.

If implementing remotely, ask Chloe to share the HTML file or screenshots from it.

---

## Final instruction

Do not redesign sorecandy into something louder. Make it clearer, more beautiful, more browsable, and more itself.

The final result should feel like:

> a haunted letterbox in a dark room; everything preserved, everything still aching, but now easy to find.
