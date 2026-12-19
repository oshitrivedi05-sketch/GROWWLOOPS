import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export function SimpleAuthPage({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-1 flex-col px-6 py-8 sm:px-10">
      <Link href="/" aria-label="Home" className="w-fit">
        <Logo />
      </Link>
      <div className="flex flex-1 flex-col items-center justify-center py-12">
        <div className="w-full max-w-sm">
          <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
          <p className="mb-8 mt-2 text-muted-foreground">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
