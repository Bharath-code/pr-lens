import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAuthState } from "@/lib/auth-server";
import { analyses, users } from "@/drizzle/schema";
import { eq, desc } from "drizzle-orm";

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unknown error";
}

export async function GET() {
  const { userId: clerkId } = await getAuthState();

  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!db) {
    return NextResponse.json({ analyses: [] });
  }

  try {
    const userRows = await db.select().from(users).where(eq(users.clerkId, clerkId));
    
    if (userRows.length === 0) {
      return NextResponse.json({ analyses: [] });
    }

    const userId = userRows[0].id;

    const userAnalyses = await db
      .select()
      .from(analyses)
      .where(eq(analyses.userId, userId))
      .orderBy(desc(analyses.createdAt))
      .limit(20);

    return NextResponse.json({ analyses: userAnalyses });
  } catch (error: unknown) {
    console.error("Error fetching history:", error);
    return NextResponse.json({ error: "Internal Server Error", details: getErrorMessage(error) }, { status: 500 });
  }
}
