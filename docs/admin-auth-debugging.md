# Admin Auth Debugging Notes

Last updated: 2026-06-02

## Status

Resolved. The signed-in author confirmed that `https://sorecandy.pattysunfish.cc/admin` loaded the dashboard after commit `446d115`.

Final working state:

- `/admin` renders the admin shell and dashboard.
- `POST /api/admin/convex-token` mints Clerk's standard `convex` JWT template.
- If production Clerk reports that the `convex` template is missing, the token route creates the standard template and retries.
- Convex uses Clerk's standard OIDC config with `applicationID: "convex"`.

## Error Timeline

Production URL: `https://sorecandy.pattysunfish.cc/admin`

After commit `159e199`, the previous `Admin auth unavailable` state changed to the Next.js error boundary:

```text
This page couldn't load
Reload to try again, or go back.
```

The admin rail is no longer visible in this state. The screenshot was reported after the Clerk session-token fallback was deployed.

Recent Vercel logs around 22:18-22:20 ICT show `GET /admin`, admin subroute prefetches, and `POST /api/admin/convex-token` as info-level requests. No server-side 500 appeared in that fetched window.

Production Convex logs then showed authenticated `cms:getDashboard` calls failing with:

```text
AUTHOR_REQUIRED: signed-in user is not the configured author.
```

This means the token handoff reached Convex and Convex recognized a user, but the session-token fallback did not provide an identity that matched the configured author allowlist.

## What Was Tried

1. Initial symptom: `/admin` showed `Admin auth unavailable`.
   - Interpretation: server-side Clerk auth had accepted the session, but the Convex React client did not have an author JWT yet.

2. Commit `24246d4` - `Fix CMS Convex auth token handoff`.
   - Added `POST /api/admin/convex-token`.
   - Minted Clerk's `convex` JWT template server-side for the configured author.
   - Updated the Convex provider to fetch that same-origin token.
   - Added token helper unit tests.
   - Verified signed-out `/admin` redirects and signed-out token route returns `401`.

3. Commit `7a26396` - `Keep CMS shell during auth handoff`.
   - Moved the Convex auth boundary inside the admin main area so the rail stays visible after server-side author auth.
   - Retried token fetch before showing unavailable state.
   - Kept private Convex reads gated behind auth readiness.

4. Commit `488151f` - `Bypass client Clerk gate for admin Convex auth`.
   - Removed the client-side Clerk auth gate from the admin Convex provider.
   - Server-authorized admin sessions now request `/api/admin/convex-token` directly instead of waiting for browser Clerk hydration.

5. Production log diagnosis after `488151f`.
   - Vercel logs showed repeated `POST /api/admin/convex-token` failures with status `500`.
   - Expanded log error from Clerk: `JWT template not found`; specifically `No JWT template exists with name: convex`.
   - Local Clerk had a `convex` template, but production Clerk did not.

6. Commit `159e199` - `Fallback to Clerk session token for CMS auth`.
   - Token helper now tries the `convex` JWT template first.
   - If Clerk reports the template is missing, it falls back to Clerk's normal session JWT.
   - Convex auth config changed to a Clerk Custom JWT provider using the Clerk issuer JWKS.
   - CMS Convex functions still enforce `ANGST_SLOP_AUTHOR_CLERK_USER_ID` / `ANGST_SLOP_AUTHOR_EMAIL`.
   - Production deploy confirmed Convex pushed to `kindred-raccoon-222.convex.cloud`.

7. Follow-up finding after `159e199`.
   - Vercel token-route 500s stopped.
   - Convex `cms:getDashboard` began running with `identityType: "user"`.
   - The query failed with `AUTHOR_REQUIRED`, so the session-token fallback moved the app past authentication but failed author authorization.
   - Local Clerk's existing `convex` JWT template includes `aud`, `email`, `name`, and `picture` claims. The production fix should restore that standard template path instead of relying on the normal session JWT.

8. Commit `446d115` - `Create missing Clerk Convex JWT template`.
   - Restored Convex auth config to Clerk's standard `domain` plus `applicationID: "convex"` setup.
   - Changed the token route to create Clerk's standard `convex` JWT template when production reports it missing, then retry token minting.
   - Removed the normal session-token fallback that caused Convex author authorization to fail.
   - Production deploy confirmed Convex pushed to `kindred-raccoon-222.convex.cloud`.
   - Signed-in author confirmed the admin dashboard loads.

## Verification Already Run

Local verification after `159e199`:

```sh
npm run test
npm run typecheck
npm run lint
npm run build
npm run test:e2e
```

Live verification after `159e199` and before the final fix:

- `https://sorecandy.pattysunfish.cc` aliases to deployment `angst-slop-9ns0wxs6i-nhat-pham-hongs-projects.vercel.app`.
- Signed-out `HEAD /admin` returns `307` to `/sign-in`.
- Signed-out `POST /api/admin/convex-token` returns `401 {"error":"AUTH_REQUIRED"}`.
- Recent Vercel logs no longer show the old `/api/admin/convex-token` 500.

Local verification after `446d115`:

```sh
npm run test
npm run typecheck
npm run lint
npm run build
npm run test:e2e
```

Live verification after `446d115`:

- Production Vercel deploy `angst-slop-832mwp97w-nhat-pham-hongs-projects.vercel.app` reached `Ready`.
- Convex production deploy completed for `kindred-raccoon-222.convex.cloud`.
- Signed-out `HEAD /admin` still redirects to `/sign-in`.
- Signed-out `POST /api/admin/convex-token` still returns `401 {"error":"AUTH_REQUIRED"}`.
- Signed-in author confirmed the dashboard loads.

## Future Debugging Steps

- If `/admin` regresses, check Vercel logs for `/api/admin/convex-token` and Convex logs for `cms:getDashboard`.
- Distinguish token-route failures from Convex query failures. A token-route failure appears in Vercel logs; a query authorization failure appears in Convex logs.
- If browser access remains opaque, add a temporary redacted admin diagnostics endpoint or client error boundary logging that reports auth/query status without exposing JWTs.
