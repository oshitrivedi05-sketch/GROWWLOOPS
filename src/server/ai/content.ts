import { z } from "zod";
import { generateObject, generateText } from "./anthropic";

export const BriefSchema = z.object({
  title: z.string().describe("Article H1, natural and specific, under 70 characters"),
  metaTitle: z.string().describe("SEO title tag, 50-60 characters, includes the primary keyword"),
  metaDescription: z.string().describe("Meta description, 140-158 characters, includes the primary keyword, invites the click"),
  slug: z.string().describe("lowercase-hyphenated URL slug, 3-7 words"),
  searchIntent: z.enum(["informational", "commercial", "transactional", "navigational"]),
  secondaryKeywords: z.array(z.string()).describe("5-8 closely related phrases to cover naturally"),
  outline: z
    .array(z.object({ heading: z.string().describe("H2 heading"), points: z.array(z.string()).describe("2-4 things this section must cover") }))
    .describe("5-9 H2 sections in reading order, ending with an FAQ section"),
});
export type Brief = z.infer<typeof BriefSchema>;

export type SiteBrand = { name: string; url: string; language: string; summary?: string; audience?: string };

const SYSTEM = `You are a senior SEO content strategist and writer. You write helpful, accurate, people-first content that ranks in Google and is easy for AI assistants to quote.
Rules: never invent statistics, studies, quotes, prices, or customer stories. If a claim needs a number you don't know, describe it qualitatively or tell the reader what to check. Prefer concrete steps, examples, and clear definitions. Write for the brand's audience, in the requested language.`;

function brandBlock(site: SiteBrand) {
  return [
    `Brand: ${site.name} (${site.url})`,
    site.summary ? `What they do: ${site.summary}` : null,
    site.audience ? `Audience: ${site.audience}` : null,
    `Language: ${site.language}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export async function generateBrief(input: { site: SiteBrand; topic: string; keyword: string; instructions?: string }) {
  return generateObject({
    schema: BriefSchema,
    system: SYSTEM,
    effort: "medium",
    prompt: `${brandBlock(input.site)}

Plan an SEO article.
Topic: ${input.topic}
Primary keyword: ${input.keyword}
${input.instructions ? `Extra instructions from the editor: ${input.instructions}` : ""}

Return the title, meta title, meta description, slug, search intent, secondary keywords and an H2 outline.`,
  });
}

export async function generateArticle(input: {
  site: SiteBrand;
  title: string;
  keyword: string;
  secondaryKeywords: string[];
  outline: { heading: string; points: string[] }[];
  instructions?: string;
  targetWords?: number;
}) {
  const words = input.targetWords ?? 1500;
  const outline = input.outline.map((s, i) => `${i + 1}. ${s.heading}\n${s.points.map((p) => `   - ${p}`).join("\n")}`).join("\n");
  return generateText({
    system: SYSTEM,
    effort: "medium",
    prompt: `${brandBlock(input.site)}

Write the full article in Markdown.
Title (use as the single # H1): ${input.title}
Primary keyword: ${input.keyword} (use it in the first 100 words, one H2, and naturally elsewhere; no stuffing)
Secondary keywords: ${input.secondaryKeywords.join(", ") || "none"}
Target length: about ${words} words.
${input.instructions ? `Editor instructions: ${input.instructions}` : ""}

Follow this outline, using each item as a ## H2 (add ### H3s where useful):
${outline}

Format: start with a 2-3 sentence answer-first introduction. Use short paragraphs, bullet lists and a table where they genuinely help. End with the FAQ section (### for each question). Mention ${input.site.name} only where it is genuinely relevant, at most twice. Output only the Markdown article, no preamble.`,
  });
}
