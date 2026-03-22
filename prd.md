# PR Analyzer — Product Requirements Document

**Version:** 1.0  
**Status:** Draft  
**Author:** Bharath  
**Last updated:** March 2026

---

## Table of Contents

1. [Problem & Solution](#1-problem--solution)
2. [Tech Stack & Architecture](#2-tech-stack--architecture)
3. [Features & MVP Scope](#3-features--mvp-scope)
4. [Scoring Formula](#4-scoring-formula)
5. [API Routes](#5-api-routes)
6. [Database Schema](#6-database-schema)
7. [Monetization](#7-monetization)
8. [Launch Plan](#8-launch-plan)

---

## 1. Problem & Solution

### The Problem

Pull requests are the most common bottleneck in engineering teams. The root cause is almost always the same — PRs are too large, touch too many systems, and have no measurable risk signal before review is requested.

The result:

- Reviewers spend 3–5x longer on large PRs than small ones
- High-risk PRs (auth, billing, migrations) receive the same process as trivial ones
- There is no feedback loop — developers ship large PRs without knowing the cost
- Review delays compound into blocked merges, late releases, and team friction

Existing tools (CodeRabbit, Copilot Review, SonarQube) solve a different problem — they review code correctness. None of them answer the question a developer actually asks before hitting "request review":

> **"Is this PR ready to be reviewed, or is it going to get blocked?"**

### The Solution

PR Analyzer is a lightweight risk intelligence tool. It takes a GitHub PR URL and returns:

- A risk score (0–100)
- An estimated review time in minutes
- A breakdown of what's driving the score
- Suggestions for how to split the PR if it's too large

It is not a code reviewer. It does not suggest refactors or find bugs. It answers one question fast: **how risky is this PR to review right now.**

### Target Users

- **Primary:** Individual software engineers who author PRs
- **Secondary:** Engineering managers who want team-level PR quality visibility
- **Distribution vector:** GitHub Actions (every PR in a repo gets scored automatically)

### Success Metrics

| Metric | 30-day target | 90-day target |
|--------|--------------|---------------|
| Total analyses run | 500 | 5,000 |
| GitHub Action installs | 10 repos | 100 repos |
| Registered users | 50 | 300 |
| MRR | $0 (free launch) | $500 |

---

## 2. Tech Stack & Architecture

### Guiding Principles

- **Fewest moving parts.** No microservices, no message queues, no Docker. One Next.js app, one database.
- **$0 to launch.** Everything runs on free tiers until first paying customer.
- **Vercel-native.** API routes, cron jobs, and edge functions all in the same Next.js project.

### Stack

| Layer | Choice | Why |
|-------|--------|-----|
| Package Manager | pnpm | Faster, disk-efficient, strict dependency management |
| Framework | Next.js 14 (App Router) | API routes + UI in one project, Vercel-native |
| UI Library | shadcn/ui | Radix UI primitives + Tailwind, accessible, premium look |
| Styling | Tailwind CSS | Utility-first, optimized build size |
| Database | Neon (serverless Postgres) | Generous free tier, no pausing issues, standard SQL |
| ORM | Drizzle ORM | Lightweight, TypeScript-first, works with Neon |
| Auth | Clerk | GitHub OAuth in 10 minutes, free up to 10k MAU |
| Rate limiting | Upstash Redis | Free tier, atomic increments, KV-style API |
| Deployment | Vercel | Zero config, free hobby tier, cron support |
| GitHub Action | Node.js / `@actions/core` | Published to GitHub Marketplace separately |

### Architecture Overview

```
User
  │
  ▼
Next.js on Vercel
  ├── /app                   (landing page + demo widget)
  ├── /dashboard             (authenticated history view)
  ├── /api/analyze           (POST — scores a PR)
  ├── /api/history           (GET — user's past analyses)
  └── /api/cron/outcomes     (GET — daily cron, fills merge data)
           │
           ├── GitHub API    (fetch PR data)
           ├── Neon Postgres (store analyses + users)
           ├── Upstash Redis (rate limiting)
           └── Clerk         (JWT verification)

GitHub Action (separate repo)
  └── calls /api/analyze on every pull_request event
```

### Key Design Decisions

**No separate API service.** All logic lives in Next.js API routes. This keeps the project as a single deployable unit and removes all DevOps overhead at MVP stage.

**Neon over Supabase.** Supabase limits free accounts to 2 projects. Neon has no project limit on the free tier and does not pause inactive databases — important for a tool where cold start latency is visible to the user.

**Drizzle over Prisma.** Drizzle generates raw SQL with full TypeScript types. Faster cold starts, simpler migrations, no Prisma Engine binary.

**Clerk over NextAuth.** GitHub OAuth + JWT extraction in one package. NextAuth requires more wiring for the same result.

---

## 3. Features & MVP Scope

### MVP Definition

The MVP has one job: prove that developers will use a PR risk score tool. Everything else is post-validation.

**In scope for MVP:**

| Feature | Description |
|---------|-------------|
| Paste-and-score | User pastes any public GitHub PR URL, gets a score with no login required |
| Risk score display | 0–100 score, low/medium/high label, animated score bar |
| Breakdown | Points attributed to files, LOC, commits, and critical path |
| Review time estimate | Estimated minutes to review, shown prominently |
| Split suggestions | Top 3 directories by file count if PR touches 3+ areas |
| Critical path detection | Highlight when PR touches auth, billing, migrations, etc. |
| GitHub OAuth sign-in | Via Clerk (requests `repo` scope), unlocks history, private repo fetching, and higher usage limits |
| Analysis history | Last 20 analyses per user, shown in dashboard |
| GitHub Action | Auto-comment on every PR with score + breakdown (updates existing comment to reduce noise). Includes a `[ ] Re-analyze` markdown checkbox for zero-friction updates. |
| Free tier rate limiting | 3 analyses/day unauthenticated, 5/month authenticated |

**Post-MVP "Moat / 10x Value" Roadmap:**
- **Local Pre-push CLI:** `npx pr-analyzer check` to analyze unpushed commits locally before the PR is even opened.
- **"Click to Split" Git Commands:** Copy-paste bash blocks provided in the UI to instantly split branches based on suggested directories.
- **Gamification Badges:** Monthly velocity reports and shareable SVG badges for developer bragging rights.

**Explicitly out of scope for MVP:**

- Team dashboards and org-level analytics
- Weekly digest emails
- Custom critical path configuration per repo (comes in v1.1)
- Paid plans and Stripe integration (validate demand first)
- AI-generated split suggestions (heuristics are enough at MVP)
- Support for GitLab or Bitbucket

### User Flows

**Unauthenticated user (landing page)**
1. Arrives at landing page
2. Pastes a GitHub PR URL into the demo widget
3. Sees score, breakdown, review time, and split suggestions
4. Hits rate limit after 3 analyses → prompted to sign in

**Authenticated user (dashboard)**
1. Signs in with GitHub via Clerk
2. Lands on `/dashboard`
3. Pastes PR URL → gets score, result saved to history
4. Can see last 20 analyses with scores and repos

**Team using GitHub Action**
1. Adds `.github/workflows/pr-risk.yml` to their repo
2. Every PR automatically receives a bot comment with the score
3. Score, label, and estimated review time posted as markdown comment
4. Optional: set `fail-on-high: true` to block PRs with score > 70

---

## 4. Scoring Formula

### Design Philosophy

The formula must feel intuitive to a developer who already has a gut sense of PR risk. It should not surprise them — it should quantify what they already feel when they look at a diff.

### Formula

```text
score = base + commit_bonus + critical_path_bonus

where:
  base              = (files_changed × 2) + ((additions + deletions) / 50)
  commit_bonus      = commits × 1.5
  critical_path_bonus = 15 if any file path matches a critical pattern, else 0

final score = min(100, max(0, round(score)))
```

### Constraints & Edge Cases

- **Lockfiles & Auto-generated Code:** The scoring engine explicitly excludes `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`, and common `codegen`/`migration` files from the `files_changed` and LOC count to prevent heavily skewed scores.
- **File Penalty Cap:** The `files_changed × 2` base penalty is capped logarithmically for simple multi-file changes (e.g., search & replace) to avoid over-penalizing.
- **DOS Protection:** If a PR exceeds 500 files or 15,000 LOC, the analyzer halts execution, saves GitHub API calls, and immediately returns a score of 100+ ("PR is too large to analyze").

### Risk Labels

| Score | Label | Color |
|-------|-------|-------|
| 0–39 | Low | Green |
| 40–69 | Medium | Amber |
| 70–100 | High | Red |

### Review Time Estimate

```
review_minutes = max(5, round((files_changed × 2) + (loc / 40)))

where loc = additions + deletions
```

### Critical Path Detection

Default patterns matched against file paths (case-insensitive substring match):

`auth`, `billing`, `payment`, `migration`, `schema`, `security`, `middleware`, `seed`

If any changed file contains one of these patterns in its path, the critical path bonus of +15 is applied and the matched patterns are listed in the result.

In v1.1, users will be able to configure their own patterns via a `pr-analyzer.yml` file in the repo root.

### Example

A PR with 18 files changed, 420 LOC, 6 commits, touching `src/auth/session.ts`:

```
base            = (18 × 2) + (420 / 50) = 36 + 8.4 = 44
commit_bonus    = 6 × 1.5 = 9
critical_path   = 15 (auth matched)
total           = 68 → Medium risk
review_minutes  = max(5, (18 × 2) + (420 / 40)) = max(5, 46.5) = 47 min
```

### Split Suggestions

If the PR touches 3 or more top-level directories, the tool suggests splitting by the top 3 directories sorted by file count. This is a heuristic for the MVP and phrased gently to acknowledge that cross-cutting vertical slices are sometimes intended.

```text
frontend/ (8 files), backend/ (6 files), migrations/ (4 files)
→ "Consider a domain split if possible: frontend/, backend/, migrations/"
```

---

## 5. API Routes

All routes are Next.js App Router API handlers at `/app/api/`.

### `POST /api/analyze`

Scores a PR. Works for both authenticated and unauthenticated requests.

**Request body:**
```
{
  prUrl: string       // required — full GitHub PR URL
  token?: string      // optional — user's GitHub token for private repos
}
```

**Headers (optional):**
```
Authorization: Bearer <clerk_jwt>
```

**Response (200):**
```
{
  analysis: {
    id, prUrl, repo, title, score, label,
    filesChanged, additions, deletions, commits,
    reviewMinutes, criticalPathHit, createdAt
  },
  score: {
    score, label, reviewMinutes,
    breakdown: { base, commitBonus, criticalPathBonus },
    splitSuggestions: string[],
    touchedCriticalPaths: string[]
  },
  prData: {
    title, author, state,
    additions, deletions, changed_files, commits
  }
}
```

**Error responses:**
- `400` — missing `prUrl`
- `401` — invalid auth token
- `422` — GitHub API error (bad URL, private repo access denied, or PR exceeds DOS limits)
- `429` — rate limit exceeded

**Rate limiting logic:**
- Unauthenticated: 3 requests per IP per day (via Upstash Redis)
- Authenticated free plan: 5 requests per month (via Postgres usage counter)
- Authenticated pro/team plan: unlimited

---

### `GET /api/history`

Returns the authenticated user's last 20 analyses. Requires `Authorization` header.

**Response (200):**
```
{
  analyses: Analysis[]   // last 20, ordered by created_at DESC
}
```

**Error responses:**
- `401` — missing or invalid auth token

---

### `GET /api/cron/outcomes`

Internal cron endpoint. Called daily by Vercel Cron at 3am UTC. Fetches outcome data (merge status, review comment count, time to merge) for unresolved analyses older than 1 hour.

This endpoint is protected by a `CRON_SECRET` environment variable checked against the `Authorization` header.

**What it does:**
1. Queries `analyses` for rows where `merged_at IS NULL` and `created_at < now - 1hr`
2. Fetches current PR state from GitHub API (merge status + review comment count)
3. Updates rows with outcome data

This data is not surfaced in the MVP UI but is stored for future analytics features.

---

## 6. Database Schema

Using Postgres on Neon with Drizzle ORM. All migrations managed via `drizzle-kit`.

### `analyses`

Stores every PR scored. The `merged_at`, `review_comments`, and `time_to_merge_hours` columns are filled in later by the cron job.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | Primary key, default `gen_random_uuid()` |
| `pr_url` | `text` | Full GitHub PR URL |
| `repo` | `text` | `owner/repo` format |
| `title` | `text` | PR title at time of analysis |
| `score` | `integer` | 0–100 |
| `label` | `text` | `low`, `medium`, or `high` |
| `files_changed` | `integer` | |
| `additions` | `integer` | |
| `deletions` | `integer` | |
| `commits` | `integer` | |
| `review_minutes` | `integer` | Estimated review time |
| `critical_path_hit` | `boolean` | True if critical pattern matched |
| `touched_critical_paths` | `text[]` | Array of matched patterns |
| `split_suggestions` | `text[]` | Array of split suggestion strings |
| `merged_at` | `timestamp` | Filled by cron — null until merged |
| `review_comments` | `integer` | Filled by cron |
| `time_to_merge_hours` | `real` | Filled by cron |
| `user_id` | `uuid` | FK to `users.id`, nullable for anon |
| `created_at` | `timestamp` | Default `now()` |

**Indexes:** `user_id`, `repo`, `created_at`

---

### `users`

Synced from Clerk on first sign-in. `clerk_id` is the Clerk user ID used for JWT verification.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | Primary key |
| `clerk_id` | `text` | Unique — Clerk's `sub` claim |
| `email` | `text` | Nullable |
| `github_token` | `text` | Nullable — cached Clerk GitHub token via `repo` scope for background jobs |
| `plan` | `text` | `free`, `pro`, or `team` — default `free` |
| `monthly_usage` | `integer` | Resets on `usage_reset_at` |
| `usage_reset_at` | `timestamp` | First day of next month |
| `created_at` | `timestamp` | Default `now()` |

**Index:** `clerk_id`

---

### `repo_configs`

Per-repo configuration. Not used in MVP — schema created now to avoid a future migration.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | Primary key |
| `repo` | `text` | `owner/repo` format |
| `user_id` | `uuid` | FK to `users.id` |
| `critical_paths` | `text[]` | Custom critical path patterns |
| `created_at` | `timestamp` | Default `now()` |

**Unique constraint:** `(repo, user_id)`

---

## 7. Monetization

### Strategy

Do not add Stripe before validation. The goal of MVP is to confirm that developers use the tool regularly enough to care about limits. Monetize after hitting 200 monthly active users.

### Pricing Tiers

| Plan | Price | Analyses / month | Features |
|------|-------|-----------------|----------|
| **Free** | $0 | 5 | Web app, analysis history |
| **Pro** | $7/mo | Unlimited | + GitHub Action, longer history (6 months) |
| **Team** | $29/mo per team | Unlimited | + Team dashboard, PR trend charts, Slack digest |

### Why These Numbers

- **$7 individual** is below the "expense without approval" threshold for most developers. Impulse purchase.
- **$29 team** is priced for an engineering manager to justify with one sentence: "It helps us ship smaller PRs." No ROI calculation needed.
- Free tier is intentionally generous — 5 analyses/month is enough for casual users but hits the limit for active engineers who open 2+ PRs per week.

### Revenue Targets

| Month | Users | MRR | Notes |
|-------|-------|-----|-------|
| 1 | 50 | $0 | Free launch, GitHub Action in Marketplace |
| 2 | 150 | $50 | First Pro signups from Action users |
| 3 | 300 | $200 | Show HN traction |
| 6 | 800 | $1,200 | First team plans |
| 9 | 1,500 | $3,000 | Word of mouth in dev communities |
| 12 | 2,500 | $5,000 | Team plan as primary revenue driver |

### GitHub Marketplace Billing (Preferred) & Dodo Payments (post-validation)

- **GitHub Marketplace Billing:** Prioritize GitHub Actions billing for Team plans. Engineering managers can install the app and explicitly route expenses through their existing repository invoice instantly without corporate credit cards.
- **Dodo Payments fallback:** Use Dodo Payments for individual pro users not purchasing via GitHub Marketplace. Dodo Payments handles global compliance and supports Indian merchants seamlessly.
- On successful checkout: update `users.plan` to `pro` or `team`
- On subscription cancel: downgrade to `free` at period end

---

## 8. Launch Plan

### Pre-launch Checklist

- [ ] Scoring engine unit tested (6+ test cases)
- [ ] API routes tested with real GitHub PRs
- [ ] GitHub Action published to Marketplace (even v0.1)
- [ ] Landing page has live demo widget working without login
- [ ] Rate limiting verified on both paths (IP and user)
- [ ] Outcome data cron running (confirm first row is populated)
- [ ] Three placeholder replace done: Twitter handle, repo URL, Vercel domain

### Phase 1 — Build in Public (Week 1)

**Goal:** Ship the GitHub Action before the landing page. Distribution first.

Tweet thread on Day 3 (before landing page is polished):
> "I hate reviewing huge PRs. So I built a tiny tool that gives every PR a risk score in 2 seconds. Here's what it looks like 👇"

Attach a screenshot of a real score on a real open source PR. Tag the repo's maintainers if the score is interesting.

### Phase 2 — Launch (Day 8)

Post all three simultaneously:

**Show HN title:**
> Show HN: I built a tool that scores GitHub PRs for risk before you request review

**Reddit r/programming title:**
> Built a tool to estimate PR review time and risk automatically — feedback welcome

**Tweet thread:** Screenshots, before/after story, link to GitHub Action

The GitHub Action is the key asset for Reddit and HN. It answers "how do I actually use this" immediately.

### Phase 3 — Sustain (Week 3–4)

- Add the Action to your own open source repos (git-scope, GitLog, WebhookBun)
- Each repo that uses the Action puts the score bot in front of contributors
- DM 10 developers who engage with the launch posts — offer to install the Action on their repo in exchange for feedback
- Submit to: Hacker News (if not done), daily.dev, Indie Hackers

### Distribution Priority Order

1. **GitHub Action** — embeds in dev workflow, creates organic visibility on every PR
2. **Show HN** — highest-quality feedback, good for credibility
3. **Twitter/X** — fastest for impressions if you have dev audience
4. **Reddit r/programming** — slower burn, longer tail traffic
5. **Indie Hackers** — MRR milestone posts once revenue starts

### Week-by-Week Sprint Plan

| Week | Focus | Done when |
|------|-------|-----------|
| 1 | Core scorer + GitHub API + `/api/analyze` | Can paste a PR URL in curl and get a score back |
| 2 | Landing page + ScoreCard UI + GitHub Action | Can demo it to someone without explaining anything |
| 3 | Auth (Clerk) + dashboard + history | Signed-in users see their last 20 analyses |
| 4 | Rate limiting + cron + launch prep | Rate limits enforced, outcome data flowing, all launch posts drafted |
| 5 | Launch day | All three posts live, GitHub Action in Marketplace |

---

## Appendix

### Related Documentation

- **Market Analysis:** See [`market_analysis.md`](./market_analysis.md) for competitive landscape, willingness-to-pay rationale, and target buyer breakdown.
- **Moat Strategy:** See [`moat_strategy.md`](./moat_strategy.md) for our 10x UX features, defensive moat against GitHub, and concierge customer service plan.

### Environment Variables

| Variable | Where | Purpose |
|----------|-------|---------|
| `DATABASE_URL` | Vercel | Neon Postgres connection string |
| `UPSTASH_REDIS_REST_URL` | Vercel | Rate limiting |
| `UPSTASH_REDIS_REST_TOKEN` | Vercel | Rate limiting |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Vercel | Clerk frontend |
| `CLERK_SECRET_KEY` | Vercel | Clerk backend verification |
| `GITHUB_TOKEN` | Vercel | Required for unauthenticated public PR analysis (provides 5,000 req/hr vs 60 req/hr IP limit) |
| `DODO_PAYMENTS_API_KEY` | Vercel | Dodo Payments secret key |
| `DODO_PAYMENTS_WEBHOOK_SECRET` | Vercel | For verifying Dodo Payments webhooks |
| `CRON_SECRET` | Vercel | Protects `/api/cron/outcomes` |

### Project Structure

```
pr-analyzer/
├── app/
│   ├── page.tsx                  landing page
│   ├── dashboard/
│   │   └── page.tsx              authenticated dashboard
│   └── api/
│       ├── analyze/route.ts      POST /api/analyze
│       ├── history/route.ts      GET /api/history
│       └── cron/
│           └── outcomes/route.ts GET /api/cron/outcomes
├── components/
│   ├── PRInput.tsx
│   └── ScoreCard.tsx
├── lib/
│   ├── scorer.ts                 pure scoring logic
│   ├── github.ts                 GitHub API client
│   ├── db.ts                     Drizzle + Neon setup
│   └── ratelimit.ts              Upstash wrapper
├── drizzle/
│   └── schema.ts                 Drizzle schema definitions
└── github-action/
    ├── action.yml
    └── src/index.ts
```

### Scoring Formula Quick Reference

```
score = (files × 2) + (loc / 50) + (commits × 1.5) + (15 if critical path)
label = low (<40) | medium (40–69) | high (70–100)
review_time = max(5, (files × 2) + (loc / 40)) minutes
```
