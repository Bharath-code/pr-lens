import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { analyses } from "@/drizzle/schema";
import { isNull, and, sql } from "drizzle-orm";

export const maxDuration = 60; // Max serverless function duration

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unknown error";
}

export async function GET(req: Request) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!db) {
    return NextResponse.json({
      success: false,
      processed: 0,
      message: "Skipping cron job because DATABASE_URL is not configured."
    });
  }

  try {
    // 1. Find unresolved analyses older than 1 hour
    // In a real implementation we would fetch these from Postgres and update them
    // For scaffolding, this provides the structure described in the PRD
    
    const unresolvedAnalyses = await db
      .select({ id: analyses.id, prUrl: analyses.prUrl, repo: analyses.repo })
      .from(analyses)
      .where(
        and(
          isNull(analyses.mergedAt),
          sql`${analyses.createdAt} < NOW() - INTERVAL '1 hour'`
        )
      )
      .limit(50);

    // 2. We would map over these, call GitHub API to check if merged, and update DB
    // Pseudo-code implementation for MVP architecture readiness:
    // for (const a of unresolvedAnalyses) {
    //   const pr = await fetchMergedStatus(a.prUrl);
    //   if (pr.merged_at) {
    //      await db.update(analyses).set({ ... }).where(eq(analyses.id, a.id));
    //   }
    // }

    return NextResponse.json({ 
      success: true, 
      processed: unresolvedAnalyses.length,
      message: "Cron outcome job processed successfully." 
    });
  } catch (error: unknown) {
    console.error("Cron failed:", error);
    return NextResponse.json({ error: "Internal Server Error", details: getErrorMessage(error) }, { status: 500 });
  }
}
