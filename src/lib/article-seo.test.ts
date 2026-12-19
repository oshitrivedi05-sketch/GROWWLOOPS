import { describe, expect, it } from "vitest";
import { articleChecks } from "./article-seo";

describe("articleChecks", () => {
  it("passes a well-formed draft and flags problems", () => {
    const body = `# Best cold brew ratio\n\nThe best cold brew ratio is 1:8. ${"word ".repeat(700)}\n\n## Why the cold brew ratio matters\n\ntext\n\n## Steps\n\ntext\n\n## FAQ\n\ntext`;
    const checks = articleChecks({
      title: "Best cold brew ratio for home",
      metaTitle: "Best Cold Brew Ratio: A Simple Guide for Home",
      metaDescription: "Find the best cold brew ratio for smooth, strong coffee at home, with steps, timings and fixes for bitter or weak batches you can use today.",
      primaryKeyword: "cold brew ratio",
      contentMarkdown: body,
      slug: "best-cold-brew-ratio",
    });
    expect(checks.every((c) => c.ok)).toBe(true);

    const bad = articleChecks({ title: "Hello", metaTitle: "x", metaDescription: "", primaryKeyword: "cold brew", contentMarkdown: "# a\n# b", slug: "Bad Slug" });
    const failed = bad.filter((c) => !c.ok).map((c) => c.id);
    expect(failed).toEqual(expect.arrayContaining(["words", "h1", "h2", "meta_title", "meta_description", "slug", "kw_title"]));
  });
});
