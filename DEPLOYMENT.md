# Deployment Setup

Repository-side status: Vercel and Convex projects linked. Convex production is configured; Clerk production auth is pending an owned domain and DNS records.

## Required Services

- Convex project with development and production deployments.
- Clerk application with the Convex integration activated.
- Vercel project connected to the Git repository.
- Custom production domain for Clerk production auth. Clerk production deploy rejects provider domains such as `*.vercel.app`.

Reference docs:

- Convex + Vercel: https://docs.convex.dev/production/hosting/vercel
- Convex + Clerk: https://docs.convex.dev/auth/clerk
- Clerk + Convex: https://clerk.com/docs/guides/development/integrations/databases/convex
- Vercel env vars: https://vercel.com/docs/environment-variables

## Deployment Status

- Vercel project: `nhat-pham-hongs-projects/angst-slop`.
- Local Vercel link: configured through `.vercel/project.json`, which is intentionally gitignored.
- Build command: source-controlled in `vercel.json` so Vercel deploys Convex before running the Next.js build.
- Convex project: `hong-nhat-pham/angst-slop`.
- Convex deployments: dev and production are provisioned; production schema and functions are deployed.
- Convex env: `CLERK_JWT_ISSUER_DOMAIN` and the author allowlist are set.
- Vercel env: production `CONVEX_DEPLOY_KEY`, development Clerk variables, auth redirects, site URL, and the author allowlist are set as sensitive variables.
- Admin auth: `/admin` intentionally shows the setup gate on Vercel Production while Clerk only has development keys. Replace the Vercel Clerk env values with production keys after `clerk deploy` succeeds on an owned domain.
- Git integration: connected to GitHub; pushes to `main` create production deployments.

## Environment Checklist

Set these in local `.env.local` and in Vercel Production/Preview as needed:

- `NEXT_PUBLIC_SITE_URL`: public origin, currently `https://unchi.pattysunfish.cc`.
- `NEXT_PUBLIC_CONVEX_URL`: Convex deployment URL.
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`: Clerk publishable key.
- `CLERK_SECRET_KEY`: Clerk secret key.
- `CLERK_JWT_ISSUER_DOMAIN`: Clerk Frontend API URL, for example `https://verb-noun-00.clerk.accounts.dev` in dev or `https://clerk.example.com` in production.
- `NEXT_PUBLIC_CLERK_SIGN_IN_URL`: `/sign-in`.
- `NEXT_PUBLIC_CLERK_SIGN_UP_URL`: `/sign-up`.
- `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL`: `/`.
- `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL`: `/`.
- `ANGST_SLOP_AUTHOR_CLERK_USER_ID` or `ANGST_SLOP_AUTHOR_EMAIL`: author allowlist. Comma-separated plural forms are also supported: `ANGST_SLOP_AUTHOR_CLERK_USER_IDS`, `ANGST_SLOP_AUTHOR_EMAILS`.
- `CONVEX_DEPLOY_KEY`: Vercel-only deploy key for `npx convex deploy`.

Also set these Convex deployment environment variables in each Convex deployment:

- `CLERK_JWT_ISSUER_DOMAIN`
- `ANGST_SLOP_AUTHOR_CLERK_USER_ID` or `ANGST_SLOP_AUTHOR_EMAIL`

## Clerk

1. Create the Clerk application.
2. Activate Clerk's Convex integration.
3. Copy the Clerk Frontend API URL into `CLERK_JWT_ISSUER_DOMAIN`.
4. Copy Clerk API keys into `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`.
5. Configure the production domain and redirect URLs for `/admin`.
6. Sign in once as the author and record the Clerk user ID, or use the author's primary email for the allowlist.

## Convex

1. Run `npx convex dev` locally after `.env.local` is set. Done for this checkout.
2. Set `CLERK_JWT_ISSUER_DOMAIN` on dev and production deployments. Done.
3. Set `ANGST_SLOP_AUTHOR_CLERK_USER_ID` or `ANGST_SLOP_AUTHOR_EMAIL` on dev and production deployments after the author signs in through Clerk.
4. Run `npx convex deploy` once production env values are ready. Done for schema/functions.
5. Generate a production deploy key and add it to Vercel as `CONVEX_DEPLOY_KEY`. Done for Vercel Production.

## Vercel

1. Create/import the Vercel project from the Git repository. Current project: `nhat-pham-hongs-projects/angst-slop`.
2. Build Command is defined in `vercel.json`:

```sh
npx convex deploy --cmd-url-env-var-name NEXT_PUBLIC_CONVEX_URL --cmd 'npm run build'
```

3. Add the Vercel env vars from the checklist.
4. Add the production domain.
5. Deploy production.

## Verification

Before deployment:

```sh
npm run lint
npm run typecheck
npm run test
npm run build
```

After deployment:

- Public homepage loads at `NEXT_PUBLIC_SITE_URL`.
- A public story page and chapter reader load without login.
- `/admin` redirects unauthenticated visitors to Clerk sign-in.
- Signed-in author can open `/admin`.
- Signed-in non-author receives the not-found boundary.
- Draft and scheduled chapters do not appear publicly.
