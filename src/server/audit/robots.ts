/**
 * robots.txt parsing and matching, following RFC 9309: the most specific matching
 * user-agent group applies, the longest matching rule wins, and Allow wins a tie.
 */

type Rule = { allow: boolean; pattern: string };
type Group = { agents: string[]; rules: Rule[] };

export type Robots = { groups: Group[]; sitemaps: string[] };

export function parseRobots(text: string): Robots {
  const groups: Group[] = [];
  const sitemaps: string[] = [];
  let current: Group | null = null;
  let lastWasAgent = false;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, "").trim();
    const sep = line.indexOf(":");
    if (sep === -1) continue;
    const key = line.slice(0, sep).trim().toLowerCase();
    const value = line.slice(sep + 1).trim();

    if (key === "user-agent") {
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else if (key === "allow" || key === "disallow") {
      lastWasAgent = false;
      // An empty Disallow means "allow everything"; it adds no rule.
      if (current && value) current.rules.push({ allow: key === "allow", pattern: value });
    } else if (key === "sitemap") {
      if (value) sitemaps.push(value);
    } else {
      lastWasAgent = false;
    }
  }
  return { groups, sitemaps };
}

/** The rules that apply to a crawler token, or null when no group (not even `*`) matches. */
function rulesFor(robots: Robots, token: string): Rule[] | null {
  const name = token.toLowerCase();
  const specific = robots.groups.filter((g) => g.agents.includes(name));
  if (specific.length) return specific.flatMap((g) => g.rules);
  const star = robots.groups.filter((g) => g.agents.includes("*"));
  if (star.length) return star.flatMap((g) => g.rules);
  return null;
}

function patternToRegex(pattern: string): RegExp {
  const anchored = pattern.endsWith("$");
  const body = (anchored ? pattern.slice(0, -1) : pattern)
    .split("*")
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*");
  return new RegExp(`^${body}${anchored ? "$" : ""}`);
}

/** Whether `token` may fetch `path` (path plus query, e.g. "/blog?page=2"). */
export function isAllowed(robots: Robots, token: string, path: string): boolean {
  const rules = rulesFor(robots, token);
  if (!rules || rules.length === 0) return true;
  let best: Rule | null = null;
  for (const rule of rules) {
    if (!patternToRegex(rule.pattern).test(path)) continue;
    if (
      !best ||
      rule.pattern.length > best.pattern.length ||
      (rule.pattern.length === best.pattern.length && rule.allow)
    ) {
      best = rule;
    }
  }
  return best ? best.allow : true;
}

/** AI crawlers we report on, with who runs them. */
export const AI_CRAWLERS = [
  { token: "GPTBot", owner: "OpenAI (training)" },
  { token: "OAI-SearchBot", owner: "ChatGPT search" },
  { token: "ClaudeBot", owner: "Anthropic" },
  { token: "PerplexityBot", owner: "Perplexity" },
  { token: "Google-Extended", owner: "Google Gemini" },
] as const;
