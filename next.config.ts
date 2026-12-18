import type { NextConfig } from "next";

const TAILWIND_LOADER = "@tailwindcss/turbopack";

// Minimal shapes of webpack's config, so we don't need webpack's own types installed.
type UseItem = string | { loader?: string; options?: unknown } | null | undefined;
type Rule = { oneOf?: unknown[]; rules?: unknown[]; use?: unknown };
type WebpackConfig = { module?: { rules?: unknown[] } };

/**
 * Webpack fallback for Tailwind CSS v4.
 *
 * Turbopack (the default bundler) compiles Tailwind through `turbopack.rules` below.
 * When Next.js runs with webpack instead (`--webpack`, or when Turbopack is unavailable
 * on a machine), that rule is ignored, `@import "tailwindcss"` is never expanded and the
 * site renders as unstyled text. This adds the same Tailwind loader to every webpack CSS
 * pipeline that uses postcss-loader, so styles compile with either bundler.
 */
function addTailwindToWebpack(config: WebpackConfig) {
  const visit = (rules: unknown[] | undefined) => {
    for (const rule of rules ?? []) {
      if (!rule || typeof rule !== "object") continue;
      const r = rule as Rule;
      if (Array.isArray(r.oneOf)) visit(r.oneOf);
      if (Array.isArray(r.rules)) visit(r.rules);
      if (!Array.isArray(r.use)) continue;
      const uses = r.use as UseItem[];
      const loaderOf = (u: UseItem) => (typeof u === "string" ? u : (u?.loader ?? ""));
      const hasPostcss = uses.some((u) => loaderOf(u).includes("postcss-loader"));
      const hasTailwind = uses.some((u) => loaderOf(u).includes(TAILWIND_LOADER));
      // Loaders run last-to-first, so appending makes Tailwind run before postcss and css-loader.
      if (hasPostcss && !hasTailwind) uses.push({ loader: TAILWIND_LOADER });
    }
  };
  visit(config.module?.rules);
  return config;
}

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: [TAILWIND_LOADER],
        as: "*.css",
      },
    },
  },
  webpack: addTailwindToWebpack,
};

export default nextConfig;
