import "server-only";

import { isClerkEnabled } from "@/lib/auth-config";

export async function getAuthState() {
  if (!isClerkEnabled()) {
    return { userId: null };
  }

  const { auth } = await import("@clerk/nextjs/server");
  return auth();
}
