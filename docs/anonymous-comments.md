# Anonymous Comments

Source: conversation on 2026-06-04

## Product Decision

Public readers can comment on individual stories and individual chapters without
signing in. Comments publish instantly, but the author can moderate, edit, hide,
show, and delete them from `/admin`.

This changes the earlier no-comments product constraint. The public archive stays
account-free, has no reader profiles, and still has no ratings.

## Public Experience

- Story hubs have a story-scoped comment thread near the bottom of the page.
- Chapter readers have a chapter-scoped comment thread after chapter navigation,
  outside the prose region.
- Story comments and chapter comments are separate threads.
- Comment cards show the exact created timestamp to the second.
- No reader name or `Anonymous` display name appears.
- Comment input accepts plain text only.
- Links are rejected. Do not allow `http://`, `https://`, `www.`, markdown
  links, bare domains, or email-style link text.
- New comments appear immediately after submission.
- Visible comments can be paginated, with newest comments first and a quiet
  `Load older comments` action.

## Implementation Status

As of 2026-06-04, story-scoped public comments are implemented on story hubs,
chapter-scoped public comments are implemented on chapter reader pages, and the
protected `/admin/comments` moderation queue is implemented. Expanded spam
guardrails remain in `TODO.md` item 28.

## Admin Experience

- `/admin/comments` is protected by the configured author boundary.
- The CMS rail includes a `Comments` navigation item with an unreviewed count
  badge.
- Filters: `Needs review`, `Visible`, `Hidden`, and `Deleted`.
- Rows show comment excerpt, target story/chapter, status, created timestamp,
  and updated/moderation timestamp when relevant.
- `Reviewed` marks an unreviewed visible comment as checked. It does not change
  public visibility. It clears the comment from `Needs review`.
- `Edit` lets the author revise comment text when a comment is salvageable but
  needs cleanup. Store `editedAt` and show the edited state in admin. Public
  edited copy can stay quiet unless a later design chooses to expose it.
- `Hide` removes a comment from public display without deleting the record.
- `Show` restores a hidden comment to public display.
- `Delete` is a soft delete in v1. Keep the record available in admin audit
  views so accidental deletion can be understood.

## Spam Guardrails

- Reject comments containing links.
- Use a hidden honeypot field.
- Reject submissions that arrive too quickly after the form is rendered.
- Store a short-lived per-source hash for cooldowns, not raw IP addresses.
- Rate-limit per source and per target.
- Reject duplicate comments on the same target.
- Cap body length, with a starting limit of 1,000 to 2,000 characters.
- Reject repeated-character and repeated-word spam patterns.
- Strip control characters and suspicious invisible Unicode before storage.
- Track repeated rejected attempts from the same hashed source and auto-hide or
  block future attempts for a cooldown window.
- Avoid CAPTCHA at launch. Add a progressive challenge only if abuse gets past
  the lighter controls.
