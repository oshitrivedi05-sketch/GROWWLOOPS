export const ARTICLE_STATUS: Record<string, { label: string; tone: "neutral" | "info" | "warning" | "success" | "danger" | "accent" | "primary" }> = {
  planned: { label: "Planned", tone: "neutral" },
  generating: { label: "Writing…", tone: "info" },
  draft: { label: "Draft", tone: "warning" },
  in_review: { label: "In review", tone: "accent" },
  scheduled: { label: "Scheduled", tone: "info" },
  published: { label: "Published", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
};
