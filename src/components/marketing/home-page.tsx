import Link from "next/link";
import {
  ArrowRight,
  Bot,
  CalendarCheck,
  Check,
  FileText,
  Globe2,
  Link2,
  MessageSquareQuote,
  Search,
  Send,
  Sparkles,
  Wrench,
} from "lucide-react";
import { Badge, buttonVariants, Card } from "@/components/ui";
import { EngineRotator } from "@/components/marketing/engine-rotator";
import { engines } from "@/lib/engines";
import { Faq, faqJsonLd } from "@/components/marketing/faq";
import { JsonLd } from "@/components/marketing/json-ld";
import { ProductTour } from "@/components/marketing/product-tour";
import { UrlForm } from "@/components/marketing/url-form";
import { site } from "@/lib/site";
import { TRIAL_DAYS } from "@/lib/pricing";

const integrations = ["WordPress", "Shopify", "Webflow", "Ghost", "Wix", "Framer", "Custom API"];

const steps = [
  {
    n: "01",
    title: "Understand your business",
    body: "Paste your URL. We learn what you sell, who buys it and how you sound, then map the keywords, competitors and AI questions worth winning.",
    tags: ["Keyword research", "Competitor analysis", "AI questions"],
  },
  {
    n: "02",
    title: "Build your visibility",
    body: "Branded articles publish on your schedule, technical issues get flagged with fixes, and backlink opportunities land in one list.",
    tags: ["Branded content", "Technical SEO", "Backlinks"],
  },
  {
    n: "03",
    title: "Grow on autopilot",
    body: "Rankings, traffic and AI mentions update in one dashboard, and the plan adjusts to what's working. Check in once a week.",
    tags: ["Google + AI search", "Weekly report"],
  },
];

const features = [
  {
    icon: FileText,
    title: "Articles that sound like you",
    body: "Researched, sourced long-form posts in your brand voice, with images, FAQs, internal links and schema built in.",
    wide: true,
  },
  { icon: CalendarCheck, title: "A content plan made for your site", body: "A rolling 30-day calendar built from what already ranks and gets cited in your niche." },
  { icon: Send, title: "Publish without lifting a finger", body: "Drafts, scheduled or auto-published to WordPress, Shopify, Webflow, Ghost and more." },
  { icon: Search, title: "Keyword research and tracking", body: "Volume, difficulty and intent for every idea, plus daily positions for the ones you track." },
  { icon: Wrench, title: "Fix what blocks your rankings", body: "Weekly audits for meta tags, headings, schema, speed, robots, sitemap and llms.txt, with copy-ready fixes." },
  { icon: Link2, title: "Backlinks, managed", body: "Track new and lost links, flag risky domains and work an outreach list built from pages AI already trusts." },
  {
    icon: Bot,
    title: "Know when AI recommends you",
    body: "See which assistants mention your brand, which competitors they prefer and which sources they cite, prompt by prompt.",
  },
];

const metrics = [
  { label: "Organic clicks", value: "4,931", change: "+312%", points: [8, 10, 9, 14, 18, 17, 24, 29, 35, 41, 47, 52] },
  { label: "Keywords in top 10", value: "186", change: "+94", points: [5, 6, 8, 9, 12, 15, 16, 20, 24, 27, 31, 34] },
  { label: "AI visibility", value: "62%", change: "+38 pts", points: [10, 12, 11, 15, 19, 22, 26, 30, 33, 38, 41, 46] },
];

function MiniChart({ points }: { points: number[] }) {
  const max = Math.max(...points);
  const d = points.map((p, i) => `${i ? "L" : "M"} ${(i / (points.length - 1)) * 200} ${60 - (p / max) * 54}`).join(" ");
  return (
    <svg viewBox="0 0 200 60" className="mt-4 h-16 w-full" aria-hidden="true">
      <path d={`${d} L 200 60 L 0 60 Z`} fill="var(--accent-soft)" />
      <path d={d} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-semibold uppercase tracking-wider text-accent">{children}</p>;
}

export function HomePage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: site.name,
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          description: site.description,
          url: site.url,
        }}
      />
      <JsonLd data={faqJsonLd()} />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_0%,var(--accent-soft),transparent),radial-gradient(40%_40%_at_85%_20%,var(--violet-soft),transparent)]" />
        <div className="mx-auto flex max-w-6xl flex-col items-center px-6 pb-14 pt-16 text-center sm:pt-24">
          <Link
            href="/#features"
            className="mb-8 inline-flex items-center gap-2 rounded-full border bg-surface px-3 py-1 text-sm shadow-sm hover:bg-surface-muted"
          >
            <Badge tone="accent">New</Badge> AI visibility tracking across 5 assistants
            <ArrowRight className="size-3.5" />
          </Link>
          <h1 className="max-w-4xl text-[2.6rem] font-extrabold leading-[1.08] sm:text-6xl lg:text-7xl">
            Grow organic traffic
            <br />
            <span className="text-gradient">on autopilot</span> from
            <span className="mt-3 block sm:mt-4">
              <EngineRotator />
            </span>
          </h1>
          <p className="mt-7 max-w-2xl text-lg text-muted-foreground sm:text-xl">
            Get found on Google and recommended by ChatGPT, Claude and Gemini, without hiring an SEO agency.
          </p>
          <div className="mt-9 flex w-full justify-center">
            <UrlForm cta={`Start ${TRIAL_DAYS}-day trial`} />
          </div>
          <ul className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {["Setup in about 5 minutes", "No card to start", "Cancel anytime"].map((t) => (
              <li key={t} className="inline-flex items-center gap-1.5">
                <Check className="size-4 text-accent" /> {t}
              </li>
            ))}
          </ul>
        </div>

        {/* Integrations strip */}
        <div className="border-y bg-surface/70 py-6">
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-6 sm:flex-row sm:justify-between">
            <p className="text-sm text-muted-foreground">Publishes to the platforms you already use</p>
            <ul className="flex flex-wrap justify-center gap-x-8 gap-y-2">
              {integrations.map((i) => (
                <li key={i} className="font-display text-base font-bold text-foreground/70">
                  {i}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Product tour */}
      <section className="py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <SectionLabel>See it in action</SectionLabel>
            <h2 className="mt-2 text-3xl font-bold sm:text-5xl">One platform for every organic channel</h2>
            <p className="mt-4 text-muted-foreground">Content, keywords, technical SEO, backlinks and AI search, working together.</p>
          </div>
          <div className="mt-10">
            <ProductTour />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-20 bg-surface-muted py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="max-w-2xl">
            <SectionLabel>How it works</SectionLabel>
            <h2 className="mt-2 text-3xl font-bold sm:text-5xl">Your organic growth, on autopilot</h2>
            <p className="mt-4 text-muted-foreground">One connected system that gets customers finding you on Google and in AI answers.</p>
          </div>
          <ol className="mt-12 grid gap-5 md:grid-cols-3">
            {steps.map((s) => (
              <li key={s.n}>
                <Card className="flex h-full flex-col p-7">
                  <span className="font-display text-5xl font-extrabold text-gradient">{s.n}</span>
                  <h3 className="mt-6 text-xl font-bold">{s.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
                  <div className="mt-6 flex flex-wrap gap-2">
                    {s.tags.map((t) => (
                      <Badge key={t}>{t}</Badge>
                    ))}
                  </div>
                </Card>
              </li>
            ))}
          </ol>
          <div className="mt-10 flex flex-col items-center gap-2 text-center">
            <Link href="/signup" className={buttonVariants({ size: "lg", className: "rounded-full" })}>
              Start growing on autopilot <ArrowRight />
            </Link>
            <p className="text-sm text-muted-foreground">Setup takes about 5 minutes.</p>
          </div>
        </div>
      </section>

      {/* What you can measure */}
      <section className="py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <SectionLabel>What you&apos;ll see</SectionLabel>
              <h2 className="mt-2 text-3xl font-bold sm:text-5xl">Growth you can measure, week by week</h2>
            </div>
            <Badge className="self-start sm:self-auto">Example dashboard, sample data</Badge>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {metrics.map((m) => (
              <Card key={m.label} className="p-6">
                <p className="text-sm text-muted-foreground">{m.label}</p>
                <div className="mt-2 flex items-end justify-between">
                  <p className="font-display text-4xl font-extrabold">{m.value}</p>
                  <Badge tone="success">{m.change}</Badge>
                </div>
                <MiniChart points={m.points} />
                <p className="mt-2 text-xs text-muted-foreground">Last 6 months</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Features bento */}
      <section id="features" className="scroll-mt-20 bg-surface-muted py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <SectionLabel>What you get</SectionLabel>
            <h2 className="mt-2 text-3xl font-bold sm:text-5xl">Everything for organic growth</h2>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <Card key={f.title} className={`p-7 transition-shadow hover:shadow-lg ${f.wide ? "lg:col-span-2" : ""}`}>
                <span className="flex size-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  <f.icon className="size-5" />
                </span>
                <h3 className="mt-5 text-lg font-bold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
              </Card>
            ))}
            <Card className="flex flex-col justify-between bg-ink p-7 text-white">
              <Globe2 className="size-6 text-accent" />
              <div>
                <h3 className="mt-5 text-lg font-bold">Write in your customers&apos; language</h3>
                <p className="mt-2 text-sm text-white/70">Plan and publish in English, Spanish, French, German, Hindi and many more.</p>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* AI visibility + free check */}
      <section id="ai-visibility" className="scroll-mt-20 bg-ink py-20 text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-accent">Free AI visibility check</p>
            <h2 className="mt-2 text-3xl font-bold sm:text-5xl">Do AI assistants recommend your website?</h2>
            <p className="mt-4 text-white/70">
              Buyers ask assistants for recommendations before they ever search. Find out whether you&apos;re named,
              who&apos;s named instead, and which sources the answers rely on.
            </p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {engines.map((e) => (
                <li key={e.name} className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1 text-sm">
                  <span className="size-2 rounded-full" style={{ background: e.color }} />
                  {e.name}
                </li>
              ))}
            </ul>
            <Link href="/signup" className={buttonVariants({ variant: "accent", size: "lg", className: "mt-8 rounded-full" })}>
              Run free check <ArrowRight />
            </Link>
          </div>
          <Card className="border-white/10 bg-white/5 p-6 text-white">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-white/50">
              <MessageSquareQuote className="size-4" /> Prompt
            </div>
            <p className="mt-2 text-lg font-semibold">&ldquo;What&apos;s the best invoicing app for a freelance designer?&rdquo;</p>
            <div className="mt-6 space-y-4">
              {(
                [
                  ["Your brand", 3, "bg-gradient-to-r from-accent to-violet"],
                  ["Competitor A", 4, "bg-white/50"],
                  ["Competitor B", 2, "bg-white/25"],
                ] as const
              ).map(([name, n, color]) => (
                <div key={name}>
                  <div className="flex justify-between text-sm">
                    <span>{name}</span>
                    <span className="text-white/60">{n} of 5 assistants</span>
                  </div>
                  <div className="mt-1.5 h-2 rounded-full bg-white/10">
                    <div className={`h-2 rounded-full ${color}`} style={{ width: `${(n / 5) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-6 text-xs text-white/40">Sample data</p>
          </Card>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20 py-20">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 lg:grid-cols-[1fr_2fr]">
          <div>
            <SectionLabel>FAQ</SectionLabel>
            <h2 className="mt-2 text-3xl font-bold sm:text-4xl">Questions, answered</h2>
            <p className="mt-3 text-muted-foreground">
              Still curious?{" "}
              <a href={`mailto:${site.supportEmail}`} className="font-semibold text-foreground underline underline-offset-4">
                Email us
              </a>
              .
            </p>
          </div>
          <Faq />
        </div>
      </section>

      {/* Final CTA */}
      <section className="px-6 pb-24">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-ink px-6 py-16 text-center text-white">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_80%_at_50%_120%,rgba(244,63,110,0.45),transparent)]" />
          <div className="relative">
            <Sparkles className="mx-auto size-6 text-accent" />
            <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-bold sm:text-5xl">Start growing where your buyers search</h2>
            <p className="mx-auto mt-4 max-w-xl text-white/70">Try every feature free for {TRIAL_DAYS} days. Setup takes about five minutes.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/signup" className={buttonVariants({ variant: "accent", size: "lg", className: "rounded-full" })}>
                Start free trial
              </Link>
              <Link
                href="/pricing"
                className={buttonVariants({ variant: "outline", size: "lg", className: "rounded-full border-white/20 bg-transparent text-white hover:bg-white/10" })}
              >
                See pricing
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

