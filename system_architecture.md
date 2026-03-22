# System Design & Architecture: PR Analyzer

Based on the Product Requirements Document (`prd.md`) and Market Analysis (`market_analysis.md`).

---

## 1. Full System Architecture

The system is designed as a monolithic Next.js App Router application deployed to Vercel, integrating with serverless infrastructure (Neon Postgres, Upstash Redis) and external services (GitHub API, Clerk Auth, Dodo Payments).

```mermaid
C4Context
    title System Architecture for PR Analyzer

    Person(developer, "Software Engineer", "Submits PRs for analysis")
    Person(em, "Engineering Manager", "Configures team settings/billing")
    
    System_Boundary(vercel, "Vercel / Next.js Serverless") {
        Container(webapp, "Web App (Next.js)", "React + Tailwind + shadcn/ui", "Frontend UI for landing page & dashboard")
        Container(api, "API Routes (Next.js)", "Node.js", "Handles PR scoring, auth callbacks, webhooks")
        Container(cron, "Cron Job (Next.js)", "Node.js", "Daily job to poll GitHub for merged PR outcomes")
    }

    System_Boundary(database_layer, "Data Layer") {
        ContainerDb(postgres, "Neon Postgres", "Serverless SQL", "Stores analyses, users, billing status")
        ContainerDb(redis, "Upstash Redis", "Serverless KV", "Rate limits unauthenticated usage by IP")
    }

    System_Ext(github_api, "GitHub API", "Fetches PR diffs, commits, statuses")
    System_Ext(github_action, "GitHub Action", "External script running on repo workflows")
    System_Ext(clerk, "Clerk Auth", "Handles GitHub OAuth & JWT generation")
    System_Ext(dodo, "Dodo Payments", "Handles Pro/Team plan billing")

    Rel(developer, webapp, "Uses via Browser")
    Rel(em, webapp, "Configures Teams via Browser")
    
    Rel(github_action, api, "POST /api/analyze on PR event")
    Rel(webapp, api, "Calls internal APIs")
    Rel(api, github_api, "Fetches PR metadata (Using PAT/Token)")
    
    Rel(api, postgres, "Reads/Writes via Drizzle ORM")
    Rel(cron, postgres, "Updates `merged_at` data")
    Rel(cron, github_api, "Polls for merge outcomes")
    
    Rel(api, redis, "Checks rate limits per IP")
    Rel(webapp, clerk, "Redirects for authentication")
    Rel(webapp, dodo, "Redirects for checkout")
    Rel(dodo, api, "Sends subscription webhooks")
```

---

## 2. User Flow Diagrams

### Core Authentication & Analysis Flow

```mermaid
flowchart TD
    A[User visits Landing Page] --> B{Paste public PR URL?}
    B -->|Yes| C[Call <code>/api/analyze</code>]
    C --> D{Check Rate Limit (Upstash)}
    D -->|Over Limit (3/day)| E[Prompt Sign In]
    D -->|Under Limit| F[Fetch GitHub API]
    F --> G[Run Scoring Engine]
    G --> H[Display ScoreCard UI]
    
    E --> I[Sign in via Clerk (GitHub OAuth)]
    I --> J[Redirect to <code>/dashboard</code>]
    J --> K[View Analysis History]
    K --> L[Paste new PR URL]
    L --> M[Call <code>/api/analyze</code> with JWT]
    M --> N{Check Usage (Postgres)}
    N -->|Over Limit (5/month free)| O[Prompt Pro Upgrade]
    N -->|Under Limit| F
```

---

## 3. User Stories

These stories directly feed into the MVP development sprints.

### As an Unauthenticated User (IC)
*   **US-1:** As a developer, I want to paste a public GitHub PR URL on the homepage so that I can see its risk score without creating an account.
*   **US-2:** As a developer, I want to see a clear explanation of *why* my score is high (e.g., touches authentication, too many files) so that I can fix it.
*   **US-3:** As a developer, I want to see an estimated human review time in minutes so I can set expectations with my team.

### As an Authenticated User (IC)
*   **US-4:** As a developer, I want to sign in with my GitHub account so I don't have to remember a new password.
*   **US-5:** As an authenticated developer, I want to analyze private repository PRs so I can use this tool for my actual day job.
*   **US-6:** As an authenticated developer, I want to see a history of the last 20 PRs I analyzed so I can track if my PRs are getting smaller over time.
*   **US-7:** As an authenticated developer hitting the free tier limit (5/mo), I want an easy way to purchase a Pro plan via Dodo Payments so I can analyze unlimited PRs.

### As a Team Member (via GitHub Action)
*   **US-8:** As an open-source contributor, I want to see a bot comment on my PR automatically with a risk score so I know if I need to split it up before requesting review.
*   **US-9:** As a repo maintainer, I want the bot to update its existing comment rather than spamming a new comment every time a commit is pushed.

---

## 4. UI Wireframes

Because the MVP relies heavily on the `shadcn/ui` aesthetic, we prioritize clean, minimalist interfaces with high visual contrast for the Risk Scores (Green = Low, Amber = Medium, Red = High).

### Screen 1: The Landing Page (`/app/page.tsx`)

```text
[Header]
Logo: PR Analyzer                             [ Sign In via GitHub ]

[Hero Section]
Title: Stop guessing if your PR is too big.
Subtitle: Paste a GitHub PR link. Get a risk score and review time 
          estimate in 2 seconds. No signup required for public repos.

[Input Widget]
+------------------------------------------------------------------+
| https://github.com/facebook/react/pull/12345            [Analyze]|
+------------------------------------------------------------------+
  ^ Unauthenticated users get 3 free public analyses per day.

[Features Section - 3 Columns (shadcn Cards)]
+------------------+  +-------------------+  +-------------------+
| ⏱️ Time Estimate |  | 🕵️ Critical Paths |  | ✂️ Split Advice   |
| Know how long    |  | Auto-detects auth,|  | AI heuristics     |
| human review     |  | billing, and core |  | tell you exactly  |
| will take.       |  | system changes.   |  | how to split it.  |
+------------------+  +-------------------+  +-------------------+
```

### Screen 2: The ScoreCard Result (Active State)

```text
[Input Widget - filled state]
+------------------------------------------------------------------+
| facebook/react#28941 - Fix Hydration Error              [Analyze]|
+------------------------------------------------------------------+

[Result Banner - Color coded (Green/Amber/Red)]
+------------------------------------------------------------------+
| (█) SCORE: 72/100  |  HIGH RISK  |  EST. REVIEW TIME: ~45 Mins   |
+------------------------------------------------------------------+

[Breakdown Section]
Risk Drivers:
 🔴 Files Changed (45)   ---------- +90 pts
 🟢 Commits (2)          ---------- +3 pts
 🟢 Additions (120 LOC)  ---------- +2 pts
 🟢 Critical Path Hit    ---------- Nope

💡 Split Suggestions:
Your PR touches 4 distinct directories. Consider a domain split:
1. `packages/react-dom/` (22 files)
2. `packages/react-reconciler/` (15 files)
```

### Screen 3: Authenticated Dashboard (`/app/dashboard/page.tsx`)

```text
[Header]
Logo: PR Analyzer                                     [ User Avatar ]

[Main Dashboard Layout]
Welcome back, @bharath! (Free Plan: 2/5 uses remaining this month) [Upgrade Pro]

+------------------------------------------------------------------+
| Paste Private or Public PR URL                          [Analyze]|
+------------------------------------------------------------------+

Recent Analyses:
+------------------------------------------------------------------+
| PR Title                     | Repo        | Score | Label       |
+------------------------------------------------------------------+
| Add Clerk Auth middleware    | my/repo     | 85    | 🔴 HIGH     |
| Fix typo in landing page     | my/repo     | 12    | 🟢 LOW      |
| Update package.json          | my/repo     |  2    | 🟢 LOW      |
+------------------------------------------------------------------+
```

### Screen 4: GitHub Action Output (Markdown Comment)

```markdown
## 🔍 PR Risk Analysis
**Score: 42/100 (Medium Risk)** 🟡
*Estimated Review Time: ~15 minutes*

**Breakdown:**
- 📁 8 files changed
- 📝 120 additions / 15 deletions
- 🚀 3 commits
- ⚠️ Touched critical path: `src/auth/session.ts`

💡 *Tip: This PR is well-sized for review. No split needed.*
```
