import { HomePage } from "@/components/marketing/home-page";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";

// Lives at the app root (not in the (marketing) group) so it shares the same header and footer explicitly.
export default function Page() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <HomePage />
      </main>
      <SiteFooter />
    </>
  );
}
