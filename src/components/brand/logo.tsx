import { cn } from "@/lib/utils";
import { site } from "@/lib/site";

/**
 * Brand mark: an upward growth arrow that loops back on itself,
 * on a black rounded tile with a coral-to-violet accent. Original artwork.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("h-8 w-8", className)}>
      <defs>
        <linearGradient id="logo-accent" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="var(--accent)" />
          <stop offset="100%" stopColor="var(--violet)" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="var(--ink)" />
      <path
        d="M8 21.5c2.6 0 4-1.6 5.4-4.1 1.5-2.6 3-4.9 6.1-4.9h3.5"
        fill="none"
        stroke="url(#logo-accent)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M20.5 9.5 24 12.5l-3.5 3" fill="none" stroke="var(--violet)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="8" cy="21.5" r="2" fill="#ffffff" />
    </svg>
  );
}

export function Logo({ className, showWordmark = true }: { className?: string; showWordmark?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      {showWordmark && (
        <span className="font-display text-lg font-extrabold tracking-tight text-foreground">{site.name}</span>
      )}
    </span>
  );
}
