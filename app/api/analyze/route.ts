import { NextResponse } from "next/server";
import { ratelimit } from "@/lib/ratelimit";
import { parseGitHubUrl, fetchPRMetaData } from "@/lib/github";
import { calculateRiskScore } from "@/lib/scorer";
import { db } from "@/lib/db";
import { getAuthState } from "@/lib/auth-server";
import { analyses, users } from "@/drizzle/schema";
import { eq, sql } from "drizzle-orm";

function getCurrentMonthStart(now: Date) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unknown error";
}

export async function POST(req: Request) {
  try {
    const actionToken = req.headers.get("x-pr-analyzer-action-token");
    const expectedActionToken = process.env.GITHUB_ACTION_API_TOKEN;
    const isTrustedGitHubAction = Boolean(
      actionToken &&
      expectedActionToken &&
      actionToken === expectedActionToken
    );

    if (actionToken && !isTrustedGitHubAction) {
      return NextResponse.json({ error: "Invalid integration token" }, { status: 401 });
    }

    const { prUrl } = await req.json();
    if (!prUrl) {
      return NextResponse.json({ error: "prUrl is required" }, { status: 400 });
    }

    const parsedUrl = parseGitHubUrl(prUrl);
    if (!parsedUrl) {
      return NextResponse.json({ error: "Invalid GitHub PR URL" }, { status: 400 });
    }

    // Auth & Rate Limiting
    const { userId: clerkId } = await getAuthState();
    let dbUserId: string | null = null;
    let githubToken: string | undefined = undefined;

    if (clerkId) {
      // Authenticated user path
      if (db) {
        try {
          const now = new Date();
          const currentMonthStart = getCurrentMonthStart(now);

          const userRows = await db.select().from(users).where(eq(users.clerkId, clerkId));
          let user = userRows[0];

          if (!user) {
            const insertedUsers = await db
              .insert(users)
              .values({
                clerkId,
                monthlyUsage: 0,
                usageResetAt: now,
              })
              .returning();

            user = insertedUsers[0];
          } else if (new Date(user.usageResetAt) < currentMonthStart) {
            const resetUsers = await db
              .update(users)
              .set({
                monthlyUsage: 0,
                usageResetAt: now,
              })
              .where(eq(users.id, user.id))
              .returning();

            user = resetUsers[0] ?? {
              ...user,
              monthlyUsage: 0,
              usageResetAt: now,
            };
          }

          if (user) {
            dbUserId = user.id;
            githubToken = user.githubToken || undefined;

            if (user.plan === "free" && user.monthlyUsage >= 5) {
              return NextResponse.json({ error: "Monthly limit reached. Please upgrade to Pro." }, { status: 429 });
            }
          }
        } catch (e) {
          console.error("DB error, proceeding without persisted user data", e);
        }
      }
    } else if (!isTrustedGitHubAction) {
      // Unauthenticated user path (IP based rate limiting)
      const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
      const { success } = await ratelimit.limit(ip);
      if (!success) {
        return NextResponse.json({ error: "Daily limit reached for unauthenticated user. Please sign in." }, { status: 429 });
      }
    }

    // Fetch PR Data
    const githubData = await fetchPRMetaData(parsedUrl.owner, parsedUrl.repo, parsedUrl.pullNumber, githubToken);
    
    if ("error" in githubData) {
      return NextResponse.json({ error: githubData.error }, { status: 422 });
    }

    const { pr, files } = githubData;

    // Run Scoring Engine
    const scoreResult = calculateRiskScore(files, pr.commits);
    if ("error" in scoreResult) {
      return NextResponse.json({ error: scoreResult.error }, { status: 422 });
    }

    // Save to DB (Fire and forget, don't fail request if DB is missing locally)
    let analysisId = "local-dev-id";
    if (db) {
      try {
        const inserted = await db.insert(analyses).values({
          prUrl: pr.url,
          repo: `${parsedUrl.owner}/${parsedUrl.repo}`,
          title: pr.title,
          score: scoreResult.score,
          label: scoreResult.label,
          filesChanged: pr.changed_files,
          additions: pr.additions,
          deletions: pr.deletions,
          commits: pr.commits,
          reviewMinutes: scoreResult.reviewMinutes,
          criticalPathHit: scoreResult.touchedCriticalPaths.length > 0,
          touchedCriticalPaths: scoreResult.touchedCriticalPaths,
          splitSuggestions: scoreResult.splitSuggestions,
          userId: dbUserId
        }).returning({ id: analyses.id });
        
        if (inserted[0]) {
           analysisId = inserted[0].id;
        }
      } catch (dbError) {
        console.error("Could not save analysis to DB", dbError);
      }

      if (dbUserId) {
        try {
          await db
            .update(users)
            .set({
              monthlyUsage: sql`${users.monthlyUsage} + 1`,
            })
            .where(eq(users.id, dbUserId));
        } catch (usageError) {
          console.error("Could not update monthly usage", usageError);
        }
      }
    }

    return NextResponse.json({
      analysis: {
        id: analysisId,
        prUrl: pr.url,
        repo: `${parsedUrl.owner}/${parsedUrl.repo}`,
        title: pr.title,
      },
      score: scoreResult,
      prData: pr
    });

  } catch (error: unknown) {
    return NextResponse.json({ error: "Internal Server Error", details: getErrorMessage(error) }, { status: 500 });
  }
}
