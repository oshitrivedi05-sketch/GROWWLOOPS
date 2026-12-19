/**
 * Which outside services are configured. Every integration in GrowLoop checks this
 * first, so a missing key shows "not set up" in the app instead of a fake result.
 * Server-only: reads secrets from the environment and never sends them to the browser.
 */
type Env = Record<string, string | undefined>;

const set = (v: string | undefined) => typeof v === "string" && v.trim().length > 0;

export function services(env: Env = process.env) {
  return {
    database: set(env.DATABASE_URL),
    anthropic: set(env.ANTHROPIC_API_KEY),
    openai: set(env.OPENAI_API_KEY),
    perplexity: set(env.PERPLEXITY_API_KEY),
    dataforseo: set(env.DATAFORSEO_LOGIN) && set(env.DATAFORSEO_PASSWORD),
    email: set(env.RESEND_API_KEY) && set(env.EMAIL_FROM),
    stripe: set(env.STRIPE_SECRET_KEY) && set(env.STRIPE_WEBHOOK_SECRET),
    google: set(env.GOOGLE_CLIENT_ID) && set(env.GOOGLE_CLIENT_SECRET),
    encryption: set(env.ENCRYPTION_KEY),
  };
}

export type Services = ReturnType<typeof services>;

/** The Claude model used for writing and analysis. Override with ANTHROPIC_MODEL. */
export function anthropicModel(env: Env = process.env) {
  return env.ANTHROPIC_MODEL?.trim() || "claude-opus-5-5";
}

export const SERVICE_LABELS: Record<keyof Services, { name: string; env: string[]; purpose: string }> = {
  database: { name: "PostgreSQL", env: ["DATABASE_URL"], purpose: "Accounts and all saved data" },
  anthropic: { name: "Anthropic (Claude)", env: ["ANTHROPIC_API_KEY"], purpose: "AI articles, keyword ideas and Claude visibility checks" },
  openai: { name: "OpenAI", env: ["OPENAI_API_KEY"], purpose: "ChatGPT visibility checks" },
  perplexity: { name: "Perplexity", env: ["PERPLEXITY_API_KEY"], purpose: "Perplexity visibility checks" },
  dataforseo: { name: "DataForSEO", env: ["DATAFORSEO_LOGIN", "DATAFORSEO_PASSWORD"], purpose: "Search volume, difficulty and keyword ideas" },
  email: { name: "Resend (email)", env: ["RESEND_API_KEY", "EMAIL_FROM"], purpose: "Password reset emails" },
  stripe: { name: "Stripe", env: ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "STRIPE_PRICE_*"], purpose: "Paid subscriptions" },
  google: { name: "Google sign-in", env: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"], purpose: "Continue with Google" },
  encryption: { name: "Encryption key", env: ["ENCRYPTION_KEY"], purpose: "Encrypting saved WordPress and webhook credentials" },
};
