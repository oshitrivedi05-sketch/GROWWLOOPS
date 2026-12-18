import type { Metadata } from "next";
import { Logo } from "@/components/brand/logo";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  StatCard,
} from "@/components/ui";

export const metadata: Metadata = { title: "Design system", robots: { index: false } };

const swatches = [
  ["Ink", "bg-ink"],
  ["Primary", "bg-primary"],
  ["Primary soft", "bg-primary-soft"],
  ["Accent", "bg-accent"],
  ["Accent soft", "bg-accent-soft"],
  ["Surface muted", "bg-surface-muted"],
  ["Success", "bg-success"],
  ["Warning", "bg-warning"],
  ["Danger", "bg-danger"],
] as const;

export default function StyleguidePage() {
  return (
    <main className="mx-auto w-full max-w-5xl space-y-12 px-6 py-12">
      <header className="space-y-3">
        <Logo />
        <h1 className="text-4xl font-extrabold">Design system</h1>
        <p className="max-w-2xl text-muted-foreground">
          Tokens and components every GrowLoop screen is built from.
        </p>
      </header>

      <section className="space-y-4">
        <h2 className="text-2xl font-bold">Colour</h2>
        <div className="grid grid-cols-3 gap-4 sm:grid-cols-5 lg:grid-cols-9">
          {swatches.map(([name, cls]) => (
            <div key={name} className="space-y-2">
              <div className={`h-16 rounded-md border ${cls}`} />
              <p className="text-xs text-muted-foreground">{name}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-bold">Type</h2>
        <p className="font-display text-5xl font-extrabold">Display heading</p>
        <p className="text-lg">Body text in Inter for long reading.</p>
        <p className="font-mono text-sm">mono: https://example.com/llms.txt</p>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-bold">Buttons and badges</h2>
        <div className="flex flex-wrap gap-3">
          <Button>Primary</Button>
          <Button variant="ink">Ink</Button>
          <Button variant="accent">Accent</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button variant="link">Link</Button>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge>Neutral</Badge>
          <Badge tone="primary">Published</Badge>
          <Badge tone="accent">New</Badge>
          <Badge tone="success">Good</Badge>
          <Badge tone="warning">Needs work</Badge>
          <Badge tone="danger">Critical</Badge>
          <Badge tone="info">Scheduled</Badge>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-bold">Cards and stats</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Organic clicks" value={4821} previous={3310} />
          <StatCard label="AI visibility" value={38} previous={41} suffix="%" />
          <StatCard label="Health score" value={82} />
        </div>
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Add your website</CardTitle>
            <CardDescription>We read your site to learn your brand and offer.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Label htmlFor="url">Website URL</Label>
            <Input id="url" placeholder="https://yourbusiness.com" />
            <Button className="w-full">Analyze my site</Button>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
