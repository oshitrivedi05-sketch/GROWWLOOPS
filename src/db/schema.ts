/**
 * Core data model for GrowLoop.
 * Auth tables (users, sessions, accounts, verifications) follow Better Auth's
 * core schema; `ownerId` / `userId` columns elsewhere reference `users.id`.
 */
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const id = () => uuid("id").primaryKey().defaultRandom();
const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};

export const planEnum = pgEnum("plan", ["free", "trial", "starter", "growth", "agency"]);
export const memberRoleEnum = pgEnum("member_role", ["owner", "admin", "editor", "viewer"]);
export const articleStatusEnum = pgEnum("article_status", [
  "planned",
  "generating",
  "draft",
  "in_review",
  "scheduled",
  "published",
  "failed",
]);
export const searchIntentEnum = pgEnum("search_intent", [
  "informational",
  "commercial",
  "transactional",
  "navigational",
]);
export const severityEnum = pgEnum("severity", ["high", "medium", "low"]);
export const promptIntentEnum = pgEnum("prompt_intent", ["buying", "comparison", "learning"]);
export const aiModelEnum = pgEnum("ai_model", ["chatgpt", "gemini", "claude", "perplexity"]);
export const backlinkStatusEnum = pgEnum("backlink_status", ["active", "lost", "broken"]);
export const cmsEnum = pgEnum("cms", ["wordpress", "webflow", "shopify", "ghost", "webhook"]);

// ── Auth (Better Auth core schema, plural table names) ─────────────────
export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  ...timestamps,
});

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    ...timestamps,
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const accounts = pgTable(
  "accounts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    ...timestamps,
  },
  (t) => [index("accounts_user_idx").on(t.userId)],
);

export const verifications = pgTable(
  "verifications",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ...timestamps,
  },
  (t) => [index("verifications_identifier_idx").on(t.identifier)],
);

// ── Workspaces and billing ─────────────────────────────────────────────
export const workspaces = pgTable("workspaces", {
  id: id(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  ownerId: text("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  plan: planEnum("plan").notNull().default("trial"),
  trialEndsAt: timestamp("trial_ends_at", { withTimezone: true }),
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  /** Stripe's subscription status (active, trialing, past_due, canceled, ...). Null until a checkout completes. */
  subscriptionStatus: text("subscription_status"),
  billingInterval: text("billing_interval"), // month | year
  currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
  ...timestamps,
});

export const workspaceMembers = pgTable(
  "workspace_members",
  {
    id: id(),
    workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    role: memberRoleEnum("role").notNull().default("editor"),
    ...timestamps,
  },
  (t) => [uniqueIndex("workspace_member_unique").on(t.workspaceId, t.userId)],
);

// ── Sites and brand profile ────────────────────────────────────────────
export const sites = pgTable("sites", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  name: text("name").notNull(),
  language: text("language").notNull().default("en"),
  country: text("country"),
  /** Brand profile learned at onboarding and editable in settings. */
  brand: jsonb("brand").$type<{
    summary?: string;
    audience?: string;
    offers?: { name: string; price?: string }[];
    voice?: string[];
    colors?: string[];
  }>(),
  writingDays: jsonb("writing_days").$type<number[]>().default([1, 2, 3, 4, 5]),
  autoPublish: boolean("auto_publish").notNull().default(false),
  /** 0 = just added, counts up through the onboarding steps; onboardedAt marks completion. */
  onboardingStep: integer("onboarding_step").notNull().default(0),
  onboardedAt: timestamp("onboarded_at", { withTimezone: true }),
  ...timestamps,
});

export const competitors = pgTable("competitors", {
  id: id(),
  siteId: uuid("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
  domain: text("domain").notNull(),
  name: text("name"),
  ...timestamps,
});

export const integrations = pgTable("integrations", {
  id: id(),
  siteId: uuid("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(), // cms:wordpress, google:gsc, google:ga4, ...
  config: jsonb("config").$type<Record<string, unknown>>().notNull().default({}),
  /** Encrypted at rest by the app layer before insert. */
  secret: text("secret"),
  connectedAt: timestamp("connected_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── Keywords and rank tracking ─────────────────────────────────────────
export const keywords = pgTable(
  "keywords",
  {
    id: id(),
    siteId: uuid("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
    phrase: text("phrase").notNull(),
    volume: integer("volume"),
    difficulty: integer("difficulty"),
    cpc: real("cpc"),
    intent: searchIntentEnum("intent"),
    cluster: text("cluster"),
    tracked: boolean("tracked").notNull().default(false),
    /** Where the phrase came from: manual, ai, dataforseo. */
    source: text("source").notNull().default("manual"),
    /** Where volume/difficulty/cpc came from (dataforseo), null when we have no real metrics. */
    metricsSource: text("metrics_source"),
    metricsUpdatedAt: timestamp("metrics_updated_at", { withTimezone: true }),
    /** rules = GrowLoop's own keyword-pattern classifier; dataforseo = provider data. */
    intentSource: text("intent_source"),
    notes: text("notes"),
    ...timestamps,
  },
  (t) => [uniqueIndex("keyword_site_phrase").on(t.siteId, t.phrase)],
);

export const keywordRankings = pgTable(
  "keyword_rankings",
  {
    id: id(),
    keywordId: uuid("keyword_id").notNull().references(() => keywords.id, { onDelete: "cascade" }),
    position: integer("position"), // null = not in top 100
    url: text("url"),
    checkedAt: timestamp("checked_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("ranking_keyword_time").on(t.keywordId, t.checkedAt)],
);

// ── Content ────────────────────────────────────────────────────────────
export const articles = pgTable(
  "articles",
  {
    id: id(),
    siteId: uuid("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    primaryKeyword: text("primary_keyword"),
    secondaryKeywords: jsonb("secondary_keywords").$type<string[]>().default([]),
    instructions: text("instructions"),
    status: articleStatusEnum("status").notNull().default("planned"),
    plannedFor: timestamp("planned_for", { withTimezone: true }),
    metaTitle: text("meta_title"),
    metaDescription: text("meta_description"),
    contentHtml: text("content_html"),
    contentMarkdown: text("content_markdown"),
    outline: jsonb("outline").$type<{ heading: string; points: string[] }[]>(),
    contentJson: jsonb("content_json"),
    coverImageUrl: text("cover_image_url"),
    schemaJsonLd: jsonb("schema_json_ld"),
    qualityScore: integer("quality_score"),
    wordCount: integer("word_count"),
    publishedUrl: text("published_url"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    /** Which model wrote it, e.g. anthropic:claude-opus-5-5. Null for hand-written articles. */
    generatedBy: text("generated_by"),
    externalId: text("external_id"),
    publishTarget: text("publish_target"),
    publishError: text("publish_error"),
    ...timestamps,
  },
  (t) => [index("article_site_planned").on(t.siteId, t.plannedFor)],
);

// ── Technical audits ───────────────────────────────────────────────────
export const audits = pgTable("audits", {
  id: id(),
  siteId: uuid("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
  score: integer("score"),
  pageSpeedScore: integer("page_speed_score"),
  llmScore: integer("llm_score"),
  technicalScore: integer("technical_score"),
  pagesAudited: integer("pages_audited").notNull().default(0),
  crawlerFiles: jsonb("crawler_files").$type<{ robots?: boolean; sitemap?: boolean; llms?: boolean }>(),
  shareToken: text("share_token").unique(),
  url: text("url"),
  /** The full report as shown in the app and exported. */
  report: jsonb("report"),
  error: text("error"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
});

export const auditIssues = pgTable("audit_issues", {
  id: id(),
  auditId: uuid("audit_id").notNull().references(() => audits.id, { onDelete: "cascade" }),
  pageUrl: text("page_url").notNull(),
  check: text("check").notNull(), // e.g. meta_title_length, missing_h1
  severity: severityEnum("severity").notNull(),
  message: text("message").notNull(),
  fix: text("fix"),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
});

// ── AI search visibility ───────────────────────────────────────────────
export const aiPrompts = pgTable("ai_prompts", {
  id: id(),
  siteId: uuid("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
  text: text("text").notNull(),
  intent: promptIntentEnum("intent").notNull().default("buying"),
  active: boolean("active").notNull().default(true),
  ...timestamps,
});

export const aiPromptRuns = pgTable(
  "ai_prompt_runs",
  {
    id: id(),
    promptId: uuid("prompt_id").notNull().references(() => aiPrompts.id, { onDelete: "cascade" }),
    model: aiModelEnum("model").notNull(),
    response: text("response").notNull(),
    brandMentioned: boolean("brand_mentioned").notNull(),
    sentiment: real("sentiment"), // -1..1
    brands: jsonb("brands").$type<{ name: string; position: number; sentiment?: number }[]>().default([]),
    citations: jsonb("citations").$type<{ url: string; domain: string; own: boolean }[]>().default([]),
    /** The exact provider model used, e.g. claude-opus-5-5 or sonar. */
    providerModel: text("provider_model"),
    ranAt: timestamp("ran_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("prompt_run_time").on(t.promptId, t.ranAt)],
);

// ── Backlinks ──────────────────────────────────────────────────────────
export const backlinks = pgTable(
  "backlinks",
  {
    id: id(),
    siteId: uuid("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
    sourceUrl: text("source_url").notNull(),
    sourceDomain: text("source_domain").notNull(),
    targetUrl: text("target_url").notNull(),
    anchor: text("anchor"),
    domainRating: integer("domain_rating"),
    nofollow: boolean("nofollow").notNull().default(false),
    spamScore: integer("spam_score"),
    status: backlinkStatusEnum("status").notNull().default("active"),
    /** Null until GrowLoop has visited the linking page at least once. */
    lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }),
    lastHttpStatus: integer("last_http_status"),
    checkDetail: text("check_detail"),
    notes: text("notes"),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("backlink_unique").on(t.siteId, t.sourceUrl, t.targetUrl)],
);

export const outreachProspects = pgTable("outreach_prospects", {
  id: id(),
  siteId: uuid("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
  domain: text("domain").notNull(),
  pageUrl: text("page_url"),
  reason: text("reason"), // e.g. "cited by ChatGPT for 'best X'"
  stage: text("stage").notNull().default("found"), // found, contacted, replied, won, lost
  notes: text("notes"),
  ...timestamps,
});

// ── Activity feed (Overview page) ──────────────────────────────────────
export const activities = pgTable(
  "activities",
  {
    id: id(),
    siteId: uuid("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(), // article.published, audit.finished, ...
    summary: text("summary").notNull(),
    data: jsonb("data").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("activity_site_time").on(t.siteId, t.createdAt)],
);

// ── Usage metering (plan limits) ───────────────────────────────────────
export const usageEvents = pgTable(
  "usage_events",
  {
    id: id(),
    workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(), // article.generated, audit.run, keywords.research, prompt.run
    quantity: integer("quantity").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("usage_workspace_kind_time").on(t.workspaceId, t.kind, t.createdAt)],
);

// ── Rate limiting (shared across server instances) ─────────────────────
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull().defaultNow(),
});
