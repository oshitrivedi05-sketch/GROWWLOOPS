import type { Metadata } from "next";
import { AuditTool } from "@/components/audit/audit-tool";
import { Badge } from "@/components/ui";

export const metadata: Metadata = {
  title: "Free SEO and AI search audit",
  description:
    "Check up to 25 pages of your site for technical SEO, on-page content and AI search readiness issues, with a clear fix for each one.",
  alternates: { canonical: "/audit" },
};

export default function AuditPage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-10 px-6 py-16 sm:py-20">
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 text-center">
        <Badge tone="accent">Free tool</Badge>
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
          Free SEO and <span className="text-gradient">AI search</span> audit
        </h1>
        <p className="text-lg text-muted-foreground">
          We crawl up to 25 pages of your site and run 30 checks covering technical SEO, on-page content and how
          ready you are for ChatGPT, Claude, Gemini and Perplexity. Each issue comes with a fix.
        </p>
      </div>

      <AuditTool />

      <p className="mx-auto max-w-2xl text-center text-xs text-muted-foreground">
        What this audit doesn&apos;t cover yet: it reads the HTML your server sends and doesn&apos;t run JavaScript, so
        sites built entirely in JavaScript may show missing content. It doesn&apos;t measure page speed scores (Core Web
        Vitals). Pages your robots.txt asks crawlers to skip are not visited.
      </p>
    </div>
  );
}
