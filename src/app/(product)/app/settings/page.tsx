import type { Metadata } from "next";
import { and, eq } from "drizzle-orm";
import { CheckCircle2, CircleDashed } from "lucide-react";
import { DeleteAccountForm, PasswordForm, ProfileForm } from "@/components/app/settings/account-forms";
import { PublishingSettings } from "@/components/app/settings/publishing-settings";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, PageHeader } from "@/components/ui";
import { db, schema } from "@/db";
import { SERVICE_LABELS, services, type Services } from "@/server/config";
import { requireContext } from "@/server/context";
import { publishingConfig } from "@/server/publishing";

export const metadata: Metadata = { title: "Settings", robots: { index: false } };

export default async function Page() {
  const ctx = await requireContext("/app/settings");
  const [credential] = await db()
    .select({ id: schema.accounts.id })
    .from(schema.accounts)
    .where(and(eq(schema.accounts.userId, ctx.user.id), eq(schema.accounts.providerId, "credential")))
    .limit(1);
  const configured = services();
  const publishing = ctx.site ? await publishingConfig(ctx.site.id) : null;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Settings" description="Your profile, password, publishing connections and account." />
      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
        </CardHeader>
        <CardContent>
          <ProfileForm name={ctx.user.name} email={ctx.user.email} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Password</CardTitle>
        </CardHeader>
        <CardContent>
          <PasswordForm hasPassword={Boolean(credential)} />
        </CardContent>
      </Card>
      {ctx.site && publishing && (
        <Card>
          <CardHeader>
            <CardTitle>Publishing for {ctx.site.name}</CardTitle>
            <CardDescription>Connect WordPress or a webhook so finished articles can be published from GrowLoop.</CardDescription>
          </CardHeader>
          <CardContent>
            <PublishingSettings siteId={ctx.site.id} config={publishing} encryptionReady={configured.encryption} />
          </CardContent>
        </Card>
      )}
      <Card>
        <CardHeader>
          <CardTitle>Connected services</CardTitle>
          <CardDescription>
            Set by whoever runs this GrowLoop installation, as server environment variables. Features that need a missing service say so instead of showing made-up data.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {(Object.keys(SERVICE_LABELS) as (keyof Services)[]).map((key) => (
              <li key={key} className="flex items-start justify-between gap-4 py-3 text-sm">
                <div>
                  <p className="font-medium">{SERVICE_LABELS[key].name}</p>
                  <p className="text-muted-foreground">{SERVICE_LABELS[key].purpose}</p>
                </div>
                {configured[key] ? (
                  <span className="inline-flex shrink-0 items-center gap-1 font-medium text-success"><CheckCircle2 className="size-4" /> Connected</span>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1 text-muted-foreground"><CircleDashed className="size-4" /> Not set up</span>
                )}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
      <Card className="border-red-200">
        <CardHeader>
          <CardTitle className="text-danger">Delete account</CardTitle>
        </CardHeader>
        <CardContent>
          <DeleteAccountForm hasPassword={Boolean(credential)} />
        </CardContent>
      </Card>
    </div>
  );
}
