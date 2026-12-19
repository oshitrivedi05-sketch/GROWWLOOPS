import { z } from "zod";
import { generateObject } from "@/server/ai/anthropic";
import type { SiteBrand } from "@/server/ai/content";

const IdeasSchema = z.object({
  ideas: z.array(z.object({ phrase: z.string(), intent: z.enum(["informational", "commercial", "transactional", "navigational"]), why: z.string().describe("One short sentence on why this fits the brand") })),
});

/** Keyword ideas from Claude. No search volumes: these are labelled as AI suggestions. */
export async function aiKeywordIdeas(site: SiteBrand, seed: string) {
  const out = await generateObject({
    schema: IdeasSchema,
    effort: "low",
    system: "You are an SEO strategist. Suggest realistic search phrases people actually type. Never state search volumes or difficulty: you don't have that data.",
    prompt: `Brand: ${site.name} (${site.url})${site.summary ? `\nWhat they do: ${site.summary}` : ""}${site.audience ? `\nAudience: ${site.audience}` : ""}\nLanguage: ${site.language}\n\nSuggest 25 keyword phrases related to "${seed}" that this brand could rank for: a mix of question keywords, long-tail and commercial phrases. Lowercase, no duplicates.`,
  });
  const seen = new Set<string>();
  return out.ideas
    .map((i) => ({ ...i, phrase: i.phrase.trim().toLowerCase() }))
    .filter((i) => i.phrase.length > 1 && i.phrase.length <= 120 && !seen.has(i.phrase) && seen.add(i.phrase));
}
