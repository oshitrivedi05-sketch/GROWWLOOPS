import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { anthropicModel, services } from "@/server/config";

export class AiNotConfiguredError extends Error {
  constructor() {
    super("AI writing isn't connected yet. The site owner needs to add ANTHROPIC_API_KEY.");
  }
}

export class AiRefusedError extends Error {}

let client: Anthropic | undefined;

/** Server-side only: the key is read from ANTHROPIC_API_KEY and never sent to the browser. */
export function anthropic() {
  if (!services().anthropic) throw new AiNotConfiguredError();
  client ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, maxRetries: 2 });
  return client;
}

// If Claude declines a request, the API retries it on a fallback model automatically.
const fallback = () => ({ betas: ["server-side-fallback-2026-07-01"] as Anthropic.Beta.AnthropicBeta[], fallbacks: "default" as const });

export function modelLabel() {
  return `anthropic:${anthropicModel()}`;
}

/** One structured call: the reply is validated against the Zod schema. */
export async function generateObject<T extends z.ZodType>({
  schema,
  system,
  prompt,
  effort = "medium",
  maxTokens = 16000,
}: {
  schema: T;
  system: string;
  prompt: string;
  effort?: "low" | "medium" | "high";
  maxTokens?: number;
}): Promise<z.infer<T>> {
  const response = await anthropic().beta.messages.parse({
    ...fallback(),
    model: anthropicModel(),
    max_tokens: maxTokens,
    system,
    output_config: { effort, format: betaZodOutputFormat(schema) },
    messages: [{ role: "user", content: prompt }],
  });
  if (response.stop_reason === "refusal") throw new AiRefusedError("The AI declined to write this. Try rewording the topic.");
  if (response.stop_reason === "max_tokens") throw new Error("The AI response was cut off. Please try again.");
  if (!response.parsed_output) throw new Error("The AI returned an unexpected format. Please try again.");
  return response.parsed_output as z.infer<T>;
}

/** Long-form text, streamed so large articles don't hit request timeouts. */
export async function generateText({ system, prompt, effort = "medium", maxTokens = 32000 }: { system: string; prompt: string; effort?: "low" | "medium" | "high"; maxTokens?: number }) {
  const stream = anthropic().beta.messages.stream({
    ...fallback(),
    model: anthropicModel(),
    max_tokens: maxTokens,
    system,
    output_config: { effort },
    messages: [{ role: "user", content: prompt }],
  });
  const message = await stream.finalMessage();
  if (message.stop_reason === "refusal") throw new AiRefusedError("The AI declined to write this. Try rewording the topic.");
  const text = message.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("").trim();
  if (!text) throw new Error("The AI returned an empty article. Please try again.");
  return { text, truncated: message.stop_reason === "max_tokens", model: message.model };
}

/** Friendly messages for API failures (bad key, rate limits, outages). */
export function describeAiError(err: unknown): string | null {
  if (err instanceof AiNotConfiguredError || err instanceof AiRefusedError) return err.message;
  if (err instanceof Anthropic.AuthenticationError) return "The Anthropic API key was rejected. Check ANTHROPIC_API_KEY.";
  if (err instanceof Anthropic.PermissionDeniedError) return "The Anthropic API key can't use this model.";
  if (err instanceof Anthropic.RateLimitError) return "The AI provider is rate limiting requests. Please try again in a minute.";
  if (err instanceof Anthropic.BadRequestError) return `The AI provider rejected the request: ${err.message}`;
  if (err instanceof Anthropic.APIConnectionError) return "Couldn't reach the AI provider. Please try again.";
  if (err instanceof Anthropic.APIError) return `The AI provider returned an error (${err.status}). Please try again.`;
  return null;
}
