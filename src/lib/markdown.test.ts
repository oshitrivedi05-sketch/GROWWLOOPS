import { describe, expect, it } from "vitest";
import { countWords, markdownToHtml } from "./markdown";

describe("markdownToHtml", () => {
  it("renders headings, paragraphs and inline formatting", () => {
    const html = markdownToHtml("# Title\n\nSome **bold** and *italic* and `code`.\nSame paragraph.");
    expect(html).toContain("<h1>Title</h1>");
    expect(html).toContain("<p>Some <strong>bold</strong> and <em>italic</em> and <code>code</code>. Same paragraph.</p>");
  });

  it("renders lists, quotes, tables and code blocks", () => {
    const html = markdownToHtml("- a\n- b\n\n1. one\n2. two\n\n> quote\n\n| A | B |\n|---|---|\n| 1 | 2 |\n\n```\n<x>\n```");
    expect(html).toContain("<ul><li>a</li><li>b</li></ul>");
    expect(html).toContain("<ol><li>one</li><li>two</li></ol>");
    expect(html).toContain("<blockquote><p>quote</p></blockquote>");
    expect(html).toContain("<th>A</th>");
    expect(html).toContain("<td>2</td>");
    expect(html).toContain("<pre><code>&lt;x&gt;</code></pre>");
  });

  it("escapes HTML and blocks unsafe links", () => {
    const html = markdownToHtml('<script>alert(1)</script> [x](javascript:alert(1)) [ok](https://a.com/?q=1&b=2)');
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("javascript:");
    expect(html).toContain('<a href="https://a.com/?q=1&amp;b=2">ok</a>');
  });

  it("counts words", () => {
    expect(countWords("# Hello world\n\n- one two")).toBe(4);
  });
});
