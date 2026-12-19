import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AuditReport } from "@/lib/audit-report";
import { AuditTool } from "./audit-tool";

const report: AuditReport = {
  url: "https://acme.com",
  finalUrl: "https://acme.com/",
  auditedAt: "2026-12-19T08:00:00.000Z",
  scores: { overall: 72, technical: 80, content: 64, ai: 70 },
  findings: [
    {
      check: "broken_links",
      title: "Broken internal links",
      severity: "high",
      category: "technical",
      fix: "Update or remove links that point to missing pages.",
      siteWide: false,
      affected: [{ url: "https://acme.com/missing", detail: "Status 404" }],
    },
    {
      check: "llms_txt_missing",
      title: "No llms.txt file",
      severity: "low",
      category: "ai",
      fix: "Add /llms.txt.",
      siteWide: true,
      affected: [{ url: "https://acme.com/llms.txt" }],
    },
  ],
  passed: [{ check: "not_https", title: "Site is not served over HTTPS", category: "technical" }],
  pages: [{ url: "https://acme.com", finalUrl: "https://acme.com/", status: 200, title: "Acme", timeMs: 120, words: 400, issues: 1, error: null }],
  siteFiles: { robotsTxt: true, sitemap: false, sitemapUrls: 0, llmsTxt: false },
  aiCrawlers: [
    { token: "GPTBot", owner: "OpenAI (training)", allowed: false },
    { token: "ClaudeBot", owner: "Anthropic", allowed: true },
  ],
  stats: { pagesAudited: 1, pagesDiscovered: 3, maxPages: 25, skippedByRobots: 0, durationMs: 4200 },
};

afterEach(() => vi.unstubAllGlobals());

describe("AuditTool", () => {
  it("validates the URL before calling the server", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<AuditTool />);
    fireEvent.click(screen.getByRole("button", { name: /run free audit/i }));
    expect(screen.getByRole("alert")).toHaveTextContent("valid website");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("runs the audit and shows the report", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(report), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    render(<AuditTool />);
    fireEvent.change(screen.getByLabelText("Website to audit"), { target: { value: "acme.com" } });
    fireEvent.click(screen.getByRole("button", { name: /run free audit/i }));

    await screen.findByTestId("audit-report");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ url: "https://acme.com" });
    expect(screen.getByTestId("score-Overall score")).toHaveTextContent("72/100");
    expect(screen.getByText("2 issues found")).toBeInTheDocument();
    expect(screen.getByText("GPTBot").closest("li")).toHaveTextContent("Blocked");

    // Filter to high only
    fireEvent.click(screen.getByRole("radio", { name: "High 1" }));
    const list = screen.getByText("Broken internal links").closest("ul")!;
    expect(within(list).queryByText("No llms.txt file")).not.toBeInTheDocument();
  });

  it("shows the server's error message", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: "The site refused the connection." }), { status: 422 })));
    render(<AuditTool />);
    fireEvent.change(screen.getByLabelText("Website to audit"), { target: { value: "acme.com" } });
    fireEvent.click(screen.getByRole("button", { name: /run free audit/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("refused the connection");
  });
});
