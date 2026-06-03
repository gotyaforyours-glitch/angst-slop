# AGENTS.md

- Published chapter transitions: standard CMS editor must not expose or server-accept `Publish now` or `Schedule` for already published chapters. Add an explicit republish/reschedule flow before allowing that state change.
- Chapter editor saves: validate title, slug, and non-empty prose on the client before calling Convex; map raw Convex chapter errors to field-level author copy.
