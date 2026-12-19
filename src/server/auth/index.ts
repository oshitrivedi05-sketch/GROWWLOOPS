import { betterAuth, type BetterAuthOptions } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { and, eq, inArray } from "drizzle-orm";
import { nextCookies } from "better-auth/next-js";
import { db, schema } from "@/db";
import { site } from "@/lib/site";
import { createTrialWorkspace } from "@/server/services/workspaces";
import { services } from "@/server/config";
import { resetPasswordEmail, sendEmail } from "@/server/email";
import { consumeRateLimit } from "@/server/net/rate-limit";
import { googleAuthEnabled } from "./providers";

const google = googleAuthEnabled()
  ? {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID as string,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
      },
    }
  : undefined;

/**
 * Better Auth server instance. Email + password is always on; Google sign-in is
 * switched on only when GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are set.
 * Created on first use, so builds and tests never need a database.
 */
function createAuth() {
  return betterAuth({
    appName: "GrowLoop",
    // BETTER_AUTH_URL wins when set; otherwise the same address as the rest of the site.
    baseURL: process.env.BETTER_AUTH_URL || site.url,
    database: (options: BetterAuthOptions) =>
      drizzleAdapter(db(), {
        provider: "pg",
        usePlural: true,
        schema: {
          users: schema.users,
          sessions: schema.sessions,
          accounts: schema.accounts,
          verifications: schema.verifications,
        },
      })(options),
    // Vercel preview deployments get their own address; trust it for that deployment only.
    trustedOrigins: process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : [],
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      autoSignIn: true,
      // Passwords are hashed by Better Auth (scrypt) before they reach the database.
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 60 * 60,
      sendResetPassword: async ({ user, url }) => {
        if (!services().email) {
          // No email service: never pretend we sent one. In development, print the link
          // so the flow can be tested; in production the page tells the person instead.
          if (process.env.NODE_ENV !== "production") console.info(`[dev] Password reset link for ${user.email}: ${url}`);
          return;
        }
        await sendEmail({ to: user.email, ...resetPasswordEmail(user.name, url) });
      },
    },
    user: {
      deleteUser: {
        enabled: true,
        // Deleting the account deletes the workspace, so a paid subscription must be cancelled first.
        beforeDelete: async (user) => {
          const [paid] = await db()
            .select({ id: schema.workspaces.id })
            .from(schema.workspaces)
            .where(and(eq(schema.workspaces.ownerId, user.id), inArray(schema.workspaces.subscriptionStatus, ["active", "trialing", "past_due"])))
            .limit(1);
          if (paid)
            throw new APIError("BAD_REQUEST", { message: "Cancel your subscription on the Billing page before deleting your account." });
        },
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30, // 30 days
      updateAge: 60 * 60 * 24, // refresh the expiry once a day of use
    },
    rateLimit: {
      enabled: process.env.NODE_ENV === "production" || process.env.AUTH_RATE_LIMIT === "on",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: 10 },
        "/sign-up/email": { window: 60 * 10, max: 5 },
        "/request-password-reset": { window: 60 * 10, max: 3 },
        "/reset-password": { window: 60 * 10, max: 10 },
        "/change-password": { window: 60 * 10, max: 10 },
      },
      // Stored in Postgres, so limits hold across every serverless instance.
      customStorage: {
        consume: async (key, rule) => {
          const r = await consumeRateLimit(`auth:${key}`, rule.max, rule.window);
          return { allowed: r.allowed, retryAfter: r.retryAfter };
        },
      },
    },
    socialProviders: google,
    databaseHooks: {
      user: {
        create: {
          // Every new account gets its own workspace on the 7-day trial.
          after: async (user) => {
            await createTrialWorkspace(user);
          },
        },
      },
    },
    plugins: [nextCookies()],
  });
}

let instance: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  instance ??= createAuth();
  return instance;
}

export type Session = ReturnType<typeof createAuth>["$Infer"]["Session"];
