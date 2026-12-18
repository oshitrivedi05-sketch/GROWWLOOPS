/** Central brand config. Rename the product here. */
export const site = {
  name: "GrowLoop",
  tagline: "Grow organic traffic from Google and AI search.",
  description:
    "GrowLoop plans, writes and publishes search-ready content, audits your site, tracks keywords and shows when ChatGPT, Gemini and Claude recommend you.",
  url: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  supportEmail: "support@growloop.example",
} as const;
