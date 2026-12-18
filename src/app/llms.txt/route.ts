import { site } from "@/lib/site";
import { plans } from "@/lib/pricing";

/** llms.txt: a plain-text guide to this site for AI crawlers. */
export function GET() {
  const pricing = plans.map((p) => `${p.name} $${p.monthly}/mo`).join(", ");
  const body = [
    `# ${site.name}`,
    "",
    `> ${site.description}`,
    "",
    "## Key pages",
    `- [Home](${site.url}/): product overview, features, FAQ`,
    `- [Pricing](${site.url}/pricing): ${pricing}`,
    "",
    "## Contact",
    `- ${site.supportEmail}`,
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
