# Environment Setup

This project currently uses the following environment variables at runtime.

## Required For Full App Functionality

### `DATABASE_URL`
- Used by: [`lib/db.ts`](/Users/bharath/Desktop/on-going-projects/pr-analyzer/lib/db.ts)
- Purpose: Connects the app and Drizzle to Neon Postgres.
- Where to get it:
  1. Create a project at [Neon](https://neon.tech/).
  2. Create a database.
  3. Copy the connection string from the Neon dashboard.
  4. Paste it into `.env.local` as `DATABASE_URL`.

### `UPSTASH_REDIS_REST_URL`
### `UPSTASH_REDIS_REST_TOKEN`
- Used by: [`lib/ratelimit.ts`](/Users/bharath/Desktop/on-going-projects/pr-analyzer/lib/ratelimit.ts)
- Purpose: Powers anonymous IP-based rate limiting.
- Where to get them:
  1. Create a Redis database at [Upstash](https://upstash.com/).
  2. Open the database details page.
  3. Copy the REST URL and REST token.
  4. Paste them into `.env.local`.

### `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
### `CLERK_SECRET_KEY`
- Used by: Clerk frontend and backend auth integration.
- Purpose: Enables GitHub sign-in, session handling, and protected routes.
- Where to get them:
  1. Create an application at [Clerk](https://clerk.com/).
  2. Enable GitHub as a social login provider in Clerk.
  3. Copy the Publishable Key and Secret Key from the Clerk dashboard.
  4. Paste them into `.env.local`.

### `GITHUB_TOKEN`
- Used by: [`lib/github.ts`](/Users/bharath/Desktop/on-going-projects/pr-analyzer/lib/github.ts)
- Purpose: Gives the server a higher GitHub API rate limit and access to public PR metadata without relying on the tiny unauthenticated quota.
- Where to get it:
  1. Go to [GitHub Developer Settings](https://github.com/settings/tokens).
  2. Create a fine-grained or classic personal access token.
  3. For public repo analysis, read access is enough.
  4. Paste the token into `.env.local`.

## Required For Internal Endpoints / Integrations

### `CRON_SECRET`
- Used by: [`app/api/cron/outcomes/route.ts`](/Users/bharath/Desktop/on-going-projects/pr-analyzer/app/api/cron/outcomes/route.ts)
- Purpose: Protects the internal cron endpoint.
- How to create it:
  1. Generate a long random string.
  2. Example command on macOS/Linux: `openssl rand -base64 32`
  3. Put that value in `.env.local` as `CRON_SECRET`.

### `GITHUB_ACTION_API_TOKEN`
- Used by: [`app/api/analyze/route.ts`](/Users/bharath/Desktop/on-going-projects/pr-analyzer/app/api/analyze/route.ts) and [`github-action/src/index.ts`](/Users/bharath/Desktop/on-going-projects/pr-analyzer/github-action/src/index.ts)
- Purpose: Authenticates the GitHub Action as a trusted first-party caller.
- How to create it:
  1. Generate a different long random string.
  2. Example command on macOS/Linux: `openssl rand -base64 32`
  3. Put the value in `.env.local` as `GITHUB_ACTION_API_TOKEN`.
  4. Add the same value as a GitHub Actions secret in the consuming repository.
  5. Pass that secret to the action as the `api-token` input.

## Local Dev Notes

- If `DATABASE_URL` is missing, the app now skips persistence instead of crashing, but dashboard history and cron-backed features will not work.
- If Upstash keys are missing, anonymous rate limiting may fail at runtime.
- If Clerk keys are missing, sign-in and protected routes will not work.
- If `GITHUB_TOKEN` is missing, GitHub API requests will use the much lower unauthenticated rate limit.
- `.env.local` is ignored by git in this repo, so it is safe to keep local-only values there.

## Suggested GitHub Action Usage

In the repository that uses the action, create a secret named something like `PR_ANALYZER_API_TOKEN`, then pass it to the action:

```yaml
- uses: ./github-action
  with:
    github-token: ${{ secrets.GITHUB_TOKEN }}
    api-token: ${{ secrets.PR_ANALYZER_API_TOKEN }}
    api-url: https://your-deployment.example.com
```
