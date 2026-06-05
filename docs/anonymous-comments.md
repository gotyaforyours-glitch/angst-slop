# Anonymous Comments

Source: conversation on 2026-06-04

## Product Decision

Public readers can comment on series, individual stories, and individual
chapters without signing in. Comments publish instantly, but the author can
moderate, edit, hide, show, and delete them from `/admin`.

This changes the earlier no-comments product constraint. The public archive stays
account-free, has no reader profiles, and still has no ratings.

## Public Experience

- Story hubs have a story-scoped comment thread near the bottom of the page.
- Series pages have a series-scoped comment thread near the bottom of the page.
- Chapter readers have a chapter-scoped comment thread after chapter navigation,
  outside the prose region.
- Series comments, story comments, and chapter comments are separate threads.
- Comment cards show the exact created timestamp to the second.
- No reader name or `Anonymous` display name appears.
- Comment input accepts plain text only.
- Links are rejected. Do not allow `http://`, `https://`, `www.`, markdown
  links, bare domains, or email-style link text.
- New comments appear immediately after submission.
- Visible comments can be paginated, with newest comments first and a quiet
  `Load older comments` action.

## Implementation Status

As of 2026-06-05, series-scoped public comments are implemented on series
pages, story-scoped public comments are implemented on story hubs,
chapter-scoped public comments are implemented on chapter reader pages, and the
protected `/admin/comments` moderation queue is implemented. Basic anonymous
comment spam guardrails are implemented without CAPTCHA.

## Admin Experience

- `/admin/comments` is protected by the configured author boundary.
- The CMS rail includes a `Comments` navigation item with an unreviewed count
  badge.
- Filters: `Needs review`, `Visible`, `Hidden`, and `Deleted`.
- Rows show comment excerpt, target series/story/chapter, status, created
  timestamp, and updated/moderation timestamp when relevant.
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

- Comments containing links are rejected before storage.
- The form includes a hidden honeypot field.
- Submissions that arrive too quickly after the form render timestamp are
  rejected.
- Server actions hash the exact source headers before calling Convex; raw IP
  values are not stored.
- Convex enforces per-source and per-target cooldowns using the source hash.
- Duplicate comments on the same series, story, or chapter are rejected.
- Body length is capped at 2,000 characters.
- Repeated-character and repeated-word spam patterns are rejected.
- Control characters and suspicious invisible Unicode are stripped before
  storage.
- Repeated rejected attempts from the same hashed source block future attempts
  for a cooldown window.
- CAPTCHA remains out of v1. Add a progressive challenge only if abuse gets
  past the lighter controls.
