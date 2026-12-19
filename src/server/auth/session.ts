import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "./index";

/** The signed-in session for this request, or null. Request-time: call it behind <Suspense>. */
export async function getSession() {
  // Read the request first: during prerendering this pauses here, before any database work.
  const requestHeaders = await headers();
  return getAuth().api.getSession({ headers: requestHeaders });
}

/** The signed-in user, or a redirect to /login (keeping where they were headed). */
export async function requireUser(next = "/app") {
  const session = await getSession();
  if (!session) redirect(`/login?next=${encodeURIComponent(next)}`);
  return session.user;
}
