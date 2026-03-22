export function isPlaceholderClerkKey(value: string | undefined) {
  if (!value) return true;

  return (
    value.includes("your_clerk_publishable_key") ||
    value.includes("your_clerk_secret_key")
  );
}

export function isClerkEnabled() {
  return (
    !isPlaceholderClerkKey(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) &&
    !isPlaceholderClerkKey(process.env.CLERK_SECRET_KEY)
  );
}
