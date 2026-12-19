import { describe, expect, it } from "vitest";
import type { AuditReport } from "./audit-report";
import { auditFileName, auditToCsv, auditToHtml } from "./audit-export";

const report: AuditReport = {
  url: "https://example.com",
  finalUrl: "https://example.com/",
  auditedAt: "2026-12-19T10:00:00.000Z",
  scores: { overall: 80, technical: 90, content: 70, ai: 75 },
  findings: [
    { check: "missing_h1", title: "Pages without an H1", severity: "medium", category: "content", fix: "Add one H1, \"clearly\"", siteWide: false, affected: [{ url: "https://example.com/a", detail: "=SUM(1)" }] },
    { check: "no_llms", title: "No llms.txt <file>", severity: "low", category: "ai", fix: "Add it", siteWide: true, affected: [] },
  ],
  passed: [{ check: "https", title: "Uses HTTPS", category: "technical" }],
  pages: [],
  siteFiles: { robotsTxt: true, sitemap: false, sitemapUrls: 0, llmsTxt: false },
  aiCrawlers: [{ token: "GPTBot", owner: "OpenAI", allowed: true }],
  stats: { pagesAudited: 3, pagesDiscovered: 3, maxPages: 25, skippedByRobots: 0, durationMs: 1200 },
};

describe("audit export", () => {
  it("builds CSV with escaping and formula protection", () => {
    const csv = auditToCsv(report);
    const lines = csv.trim().split("\r\n");
    expect(lines[0]).toBe("Severity,Category,Issue,Page,Detail,How to fix");
    expect(lines[1]).toContain(`'=SUM(1)`);
    expect(lines[1]).toContain(`"Add one H1, ""clearly"""`);
    expect(lines[2]).toContain("(site-wide)");
  });

  it("builds escaped printable HTML", () => {
    const html = auditToHtml(report);
    expect(html).toContain("No llms.txt &lt;file&gt;");
    expect(html).toContain("<b>80</b>");
    expect(html).not.toContain("<file>");
  });

  it("names files by host and date", () => {
    expect(auditFileName(report, "csv")).toBe("growloop-audit-example.com-2026-12-19.csv");
  });
});
