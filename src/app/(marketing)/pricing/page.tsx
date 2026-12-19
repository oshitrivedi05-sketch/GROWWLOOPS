import type { Metadata } from "next";
import { Faq, faqJsonLd, faqs } from "@/components/marketing/faq";
import { JsonLd } from "@/components/marketing/json-ld";
import { PricingTable } from "@/components/marketing/pricing-table";
import { plans, TRIAL_DAYS } from "@/lib/pricing";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Pricing",
  description: `Simple plans for AI content, keyword tracking, site audits and AI visibility. ${TRIAL_DAYS}-day free trial.`,
  alternates: { canonical: "/pricing" },
};

const fmt = (v: number | string) => (typeof v === "number" ? v.toLocaleString("en-US") : "Unlimited");

const rows: [string, (p: (typeof plans)[number]) => string][] = [
  ["Websites", (p) => fmt(p.limits.sites)],
  ["AI articles / month", (p) => fmt(p.limits.articlesPerMonth)],
  ["Tracked keywords", (p) => fmt(p.limits.trackedKeywords)],
  ["AI prompts tracked", (p) => fmt(p.limits.aiPrompts)],
  ["Site audits / month", (p) => fmt(p.limits.auditsPerMonth)],
  ["AI answer checks / month", (p) => fmt(p.limits.promptRunsPerMonth)],
];

const pricingFaqs = faqs.filter((f) => /cancel|review|publish/i.test(f.q));

export default function PricingPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: site.name,
          description: site.description,
          offers: plans.map((p) => ({
            "@type": "Offer",
            name: p.name,
            price: p.monthly,
            priceCurrency: "USD",
            url: `${site.url}/pricing`,
          })),
        }}
      />
      <JsonLd data={faqJsonLd(pricingFaqs)} />
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="text-center">
          <h1 className="text-4xl font-extrabold sm:text-5xl">Pricing that grows with you</h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
            Every plan includes content, keywords, audits, AI visibility and backlinks. Try any plan free for{" "}
            {TRIAL_DAYS} days.
          </p>
        </div>
        <div className="mt-12">
          <PricingTable />
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 pb-20">
        <h2 className="text-2xl font-bold">Compare plans</h2>
        <div className="mt-6 overflow-x-auto rounded-lg border bg-surface">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="border-b bg-surface-muted text-left">
                <th className="p-4 font-semibold">Limit</th>
                {plans.map((p) => (
                  <th key={p.id} className="p-4 font-semibold">
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, get]) => (
                <tr key={label} className="border-b last:border-0">
                  <td className="p-4 text-muted-foreground">{label}</td>
                  {plans.map((p) => (
                    <td key={p.id} className="p-4 font-medium">
                      {get(p)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-6 pb-24">
        <h2 className="text-center text-2xl font-bold">Billing questions</h2>
        <div className="mt-8">
          <Faq items={pricingFaqs} />
        </div>
      </section>
    </>
  );
}
