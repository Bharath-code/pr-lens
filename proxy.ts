import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { isClerkEnabled } from "@/lib/auth-config";

const clerkEnabled = isClerkEnabled();

export default async function proxy(req: NextRequest, event: NextFetchEvent) {
  if (!clerkEnabled) {
    return NextResponse.next();
  }

  const { clerkMiddleware, createRouteMatcher } = await import("@clerk/nextjs/server");
  const isProtectedRoute = createRouteMatcher(["/dashboard(.*)", "/api/history(.*)"]);

  const middleware = clerkMiddleware(async (auth, nextReq) => {
    if (isProtectedRoute(nextReq)) {
      await auth.protect();
    }
  });

  return middleware(req, event);
}

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
};
