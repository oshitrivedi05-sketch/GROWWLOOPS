import Link from "next/link";
import { Logo } from "@/components/brand/logo";

/** Simple placeholder used by legal pages and the auth routes until later phases. */
export function PlaceholderPage({
  title,
  body,
  showLogo = false,
}: {
  title: string;
  body: string;
  showLogo?: boolean;
}) {
  return (
    <div className="mx-auto flex max-w-3xl flex-1 flex-col items-center justify-center gap-4 px-6 py-24 text-center">
      {showLogo && (
        <Link href="/" aria-label="Home">
          <Logo />
        </Link>
      )}
      <h1 className="text-4xl font-extrabold">{title}</h1>
      <p className="text-muted-foreground">{body}</p>
    </div>
  );
}
