import { site } from "@/lib/site";
import { ChevronDown } from "lucide-react";

export const faqs = [
  {
    q: `Do I need to know SEO to use ${site.name}?`,
    a: `No. Add your website and ${site.name} learns what you sell, researches the searches your buyers make and builds a content plan. Every report explains what changed and what to do next in plain language.`,
  },
  {
    q: "What is GEO, and how is it different from SEO?",
    a: `Generative engine optimization is about being named and cited when people ask AI assistants like ChatGPT, Gemini, Claude or Perplexity for advice. SEO gets you ranked in search results; GEO gets you into the answer. ${site.name} tracks and improves both.`,
  },
  {
    q: "Will search engines penalize AI-written articles?",
    a: `Search engines reward helpful, original content regardless of how it was produced. ${site.name} researches every topic, cites sources, writes in your brand voice and gives each draft a quality score so you can review before anything goes live.`,
  },
  {
    q: "Can I review articles before they are published?",
    a: "Yes. Auto-publishing is off by default. Every article lands as a draft you can edit, regenerate or schedule. Turn on auto-publish once you trust the output.",
  },
  {
    q: "Which website platforms can I publish to?",
    a: "WordPress, Webflow, Shopify and Ghost out of the box, plus a webhook for any other CMS or custom stack.",
  },
  {
    q: "How do you build backlinks?",
    a: `We don't run link schemes. ${site.name} monitors your backlink profile, flags lost and risky links, and finds real opportunities, such as pages AI assistants already cite in your category, then tracks your outreach to them.`,
  },
  {
    q: "Can I cancel anytime?",
    a: "Yes. Plans are month to month or yearly, and you can cancel from your billing settings. Everything you created stays yours to export.",
  },
];

export function Faq({ items = faqs }: { items?: typeof faqs }) {
  return (
    <div className="divide-y rounded-lg border bg-surface">
      {items.map((f) => (
        <details key={f.q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
            {f.q}
            <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
        </details>
      ))}
    </div>
  );
}

export function faqJsonLd(items = faqs) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}
