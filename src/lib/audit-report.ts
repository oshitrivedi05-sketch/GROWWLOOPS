/** The audit report as sent to the browser. Shared by the server audit and the report UI. */

export type Severity = "high" | "medium" | "low";
export type Category = "technical" | "content" | "ai";

export type AuditReport = {
  url: string;
  finalUrl: string;
  auditedAt: string;
  scores: { overall: number; technical: number; content: number; ai: number };
  findings: {
    check: string;
    title: string;
    severity: Severity;
    category: Category;
    fix: string;
    siteWide: boolean;
    affected: { url: string; detail?: string }[];
  }[];
  passed: { check: string; title: string; category: Category }[];
  pages: {
    url: string;
    /** Where the page ended up after redirects (same as url when there were none). */
    finalUrl: string;
    status: number;
    title: string | null;
    timeMs: number;
    words: number | null;
    issues: number;
    error: string | null;
  }[];
  siteFiles: { robotsTxt: boolean; sitemap: boolean; sitemapUrls: number; llmsTxt: boolean };
  aiCrawlers: { token: string; owner: string; allowed: boolean }[];
  stats: {
    pagesAudited: number;
    pagesDiscovered: number;
    maxPages: number;
    skippedByRobots: number;
    durationMs: number;
  };
};

export const CATEGORY_LABELS: Record<Category, string> = {
  technical: "Technical",
  content: "On-page content",
  ai: "AI search readiness",
};
