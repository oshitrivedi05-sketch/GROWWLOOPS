/** Google sign-in shows up only when both credentials are configured. */
export function googleAuthEnabled(env: Record<string, string | undefined> = process.env) {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}
