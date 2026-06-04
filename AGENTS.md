# AGENTS.md

- Published chapter transitions: standard CMS editor must not expose or server-accept `Publish now` or `Schedule` for already published chapters. Add an explicit republish/reschedule flow before allowing that state change.
- Chapter editor saves: validate title, slug, and non-empty prose on the client before calling Convex; map raw Convex chapter errors to field-level author copy.
- Public direct-start links: if a card links straight to a chapter for a warned story, show the warning tags near that action or route through the story hub instead.
- CMS scheduled timestamps: use a scheduling-specific formatter with exact time and timezone; do not reuse public date-only formatting for author scheduling state.
- CMS forms: required field errors need stable IDs plus `aria-describedby` or `role="alert"`; save confirmations need `role="status"`.
- Reader progress: measure against the prose region, not full document chrome; scene breaks must keep accessible separator semantics.
- Public sample fallback: keep sample archive/reader URLs active until Convex has at least one public story; tags or series alone must not disable fallback.
- Public story visibility: a published chapter is a public signal. Publishing a chapter from a draft story must promote the story to ongoing, and public queries must not fall back to sample stories when live published chapters exist.
- Query boundaries: public reader and CMS editor should fetch chapter blocks through chapter-scoped queries; nav counts must not depend on the full CMS dashboard.
- Local Clerk dev: do not run Clerk proxy over every public route. Keep `src/proxy.ts` scoped to admin/API Clerk surfaces and skip internal Clerk request-data re-entry, otherwise dev routes can loop on `dev-browser-missing`.
- Env inspection: never include `.env*` in broad search globs. Query exact env names only and print status/shape, not values.
- Convex env inspection: `npx convex env list` prints values. Do not use it for status checks; use exact env-name operations with redacted/status-only output.
- Client forms using server actions: keep `useActionState` initial state in a client module; `use server` files should export async actions only, or initial render can treat exported values as server references.
- Convex generic index builders: do not chain multiple `.eq()` calls unless the typed API proves it; generic `withIndex` ranges may only type the first equality, so filter remaining predicates after collection.
- Playwright webServer already runs `npm run build`; do not run Playwright in parallel with a separate Next build or the `.next` build lock will fail.
- Public UI Playwright checks that do not need live Convex should set `NEXT_PUBLIC_CONVEX_URL=https://your-convex-deployment.convex.cloud` to force the sample fallback; live Convex fetch timeouts are not UI regressions.
- Public comment validation order: keep honeypot first, then body/link/spam validation, then timing/cooldown checks; do not let `too_fast` mask link/body errors.
- Client form render purity: do not call `Date.now()` during render for hidden metadata; set DOM-only timestamp fields from an effect/ref or React compiler lint will fail.
