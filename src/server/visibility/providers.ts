import type Anthropic from "@anthropic-ai/sdk";
import { anthropic } from "@/server/ai/anthropic";
import { anthropicModel, services } from "@/server/config";

export type ProviderId = "claude" | "chatgpt" | "perplexity";

export type ProviderAnswer = { provider: ProviderId; model: string; text: string; citations: string[] };

export const PROVIDERS: Record<ProviderId, { label: string; env: string[]; note: string }> = {
  claude: { label: "Claude", env: ["ANTHROPIC_API_KEY"], note: "Claude API with web search, the same kind of answer claude.ai gives with search on." },
  chatgpt: { label: "ChatGPT", env: ["OPENAI_API_KEY"], note: "OpenAI Responses API with web search. Close to, but not identical to, the ChatGPT app." },
  perplexity: { label: "Perplexity", env: ["PERPLEXITY_API_KEY"], note: "Perplexity Sonar API, which answers from live search results." },
};

export function availableProviders(): ProviderId[] {
  const s = services();
  return (["claude", "chatgpt", "perplexity"] as const).filter((p) => (p === "claude" ? s.anthropic : p === "chatgpt" ? s.openai : s.perplexity));
}

const SYSTEM_HINT = (country?: string | null) =>
  `Answer the way you would for a regular user asking this question${country ? ` in ${country}` : ""}. Recommend specific products, brands or companies where it helps, and cite sources.`;

async function askClaude(prompt: string, country?: string | null): Promise<ProviderAnswer> {
  const model = anthropicModel();
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: prompt }];
  const texts: string[] = [];
  const urls: string[] = [];
  for (let turn = 0; turn < 3; turn++) {
    const res = await anthropic().beta.messages.create({
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      model,
      max_tokens: 8000,
      system: SYSTEM_HINT(country),
      output_config: { effort: "low" },
      tools: [{ type: "web_search_20260318", name: "web_search", max_uses: 3 }],
      messages,
    });
    for (const block of res.content) {
      if (block.type === "text") {
        texts.push(block.text);
        for (const c of block.citations ?? []) if (c.type === "web_search_result_location") urls.push(c.url);
      } else if (block.type === "web_search_tool_result" && Array.isArray(block.content)) {
        for (const r of block.content) if (r.type === "web_search_result") urls.push(r.url);
      }
    }
    if (res.stop_reason !== "pause_turn") break;
    messages.push({ role: "assistant", content: res.content });
  }
  return { provider: "claude", model, text: texts.join("").trim(), citations: urls };
}

async function askChatGpt(prompt: string, country?: string | null): Promise<ProviderAnswer> {
  const model = process.env.OPENAI_MODEL?.trim() || "gpt-5-mini";
  const res = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ model, instructions: SYSTEM_HINT(country), input: prompt, tools: [{ type: "web_search" }] }),
    signal: AbortSignal.timeout(90_000),
  });
  if (!res.ok) throw new Error(`OpenAI returned ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = (await res.json()) as { output?: { type: string; content?: { type: string; text?: string; annotations?: { type: string; url?: string }[] }[] }[] };
  const texts: string[] = [];
  const urls: string[] = [];
  for (const item of data.output ?? [])
    for (const c of item.type === "message" ? (item.content ?? []) : [])
      if (c.type === "output_text") {
        texts.push(c.text ?? "");
        for (const a of c.annotations ?? []) if (a.type === "url_citation" && a.url) urls.push(a.url);
      }
  return { provider: "chatgpt", model, text: texts.join("\n").trim(), citations: urls };
}

async function askPerplexity(prompt: string, country?: string | null): Promise<ProviderAnswer> {
  const model = process.env.PERPLEXITY_MODEL?.trim() || "sonar";
  const res = await fetch("https://api.perplexity.ai/chat/completions", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.PERPLEXITY_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ model, messages: [{ role: "system", content: SYSTEM_HINT(country) }, { role: "user", content: prompt }] }),
    signal: AbortSignal.timeout(90_000),
  });
  if (!res.ok) throw new Error(`Perplexity returned ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[]; citations?: string[]; search_results?: { url?: string }[] };
  const urls = [...(data.citations ?? []), ...(data.search_results ?? []).map((s) => s.url ?? "")].filter(Boolean);
  return { provider: "perplexity", model, text: data.choices?.[0]?.message?.content?.trim() ?? "", citations: urls };
}

export async function askProvider(provider: ProviderId, prompt: string, country?: string | null) {
  if (provider === "claude") return askClaude(prompt, country);
  if (provider === "chatgpt") return askChatGpt(prompt, country);
  return askPerplexity(prompt, country);
}
