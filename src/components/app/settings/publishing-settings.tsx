"use client";

import { useRouter } from "next/navigation";
import { Alert, Badge, Button, Input, NotConfigured } from "@/components/ui";
import { Field, Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { connectWebhook, connectWordPress, disconnectPublishing } from "@/server/actions/publishing";
import type { PublishingConfig } from "@/server/publishing";
import { ActionForm } from "../action-form";

export function PublishingSettings({ siteId, config, encryptionReady }: { siteId: string; config: PublishingConfig; encryptionReady: boolean }) {
  const router = useRouter();
  if (!encryptionReady)
    return <NotConfigured service="Credential encryption" env={["ENCRYPTION_KEY"]}>Publishing credentials are stored encrypted. Saving them turns on once the site owner adds</NotConfigured>;
  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold">WordPress</h3>
          {config.wordpress ? <Badge tone="success">Connected</Badge> : <Badge>Not connected</Badge>}
        </div>
        {config.wordpress ? (
          <div className="flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between">
            <p>
              {config.wordpress.siteUrl} as <span className="font-medium">{config.wordpress.username}</span>. New posts are created as{" "}
              <span className="font-medium">{config.wordpress.defaultStatus === "publish" ? "published" : "drafts"}</span>.
            </p>
            <form action={disconnectPublishing}>
              <input type="hidden" name="siteId" value={siteId} />
              <input type="hidden" name="kind" value="publish:wordpress" />
              <Button type="submit" variant="outline" size="sm">Disconnect</Button>
            </form>
          </div>
        ) : (
          <ActionForm action={connectWordPress} className="flex flex-col gap-4">
            {(state) => (
              <>
                <input type="hidden" name="siteId" value={siteId} />
                <p className="text-sm text-muted-foreground">
                  In WordPress, go to Users, then Profile, then Application Passwords, and create one named GrowLoop. Your normal login password won&apos;t work here.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="WordPress site address" htmlFor="wp-url" error={state.fields?.siteUrl}>
                    <Input id="wp-url" name="siteUrl" placeholder="blog.yourbusiness.com" />
                  </Field>
                  <Field label="WordPress username" htmlFor="wp-user" error={state.fields?.username}>
                    <Input id="wp-user" name="username" autoComplete="off" />
                  </Field>
                  <Field label="Application password" htmlFor="wp-pass" error={state.fields?.appPassword}>
                    <Input id="wp-pass" name="appPassword" type="password" autoComplete="off" placeholder="xxxx xxxx xxxx xxxx" />
                  </Field>
                  <Field label="New posts are created as" htmlFor="wp-status">
                    <Select id="wp-status" name="defaultStatus" defaultValue="draft">
                      <option value="draft">Drafts (review in WordPress)</option>
                      <option value="publish">Published immediately</option>
                    </Select>
                  </Field>
                </div>
                <div><SubmitButton pendingText="Checking with WordPress…">Connect WordPress</SubmitButton></div>
              </>
            )}
          </ActionForm>
        )}
      </section>

      <section className="flex flex-col gap-3 border-t pt-6">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold">Webhook</h3>
          {config.webhook ? <Badge tone="success">Connected</Badge> : <Badge>Not connected</Badge>}
        </div>
        <p className="text-sm text-muted-foreground">
          For Webflow, Shopify, Ghost, Zapier, Make or your own code: GrowLoop sends a signed JSON POST with the article. Verify the{" "}
          <code className="text-xs">x-growloop-signature</code> header (HMAC-SHA256 of <code className="text-xs">timestamp.body</code>).
        </p>
        {config.webhook ? (
          <div className="flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between">
            <p className="break-all">{config.webhook.url}</p>
            <form action={disconnectPublishing}>
              <input type="hidden" name="siteId" value={siteId} />
              <input type="hidden" name="kind" value="publish:webhook" />
              <Button type="submit" variant="outline" size="sm">Remove</Button>
            </form>
          </div>
        ) : (
          <ActionForm action={connectWebhook} className="flex flex-col gap-3">
            {(state) => (
              <>
                <input type="hidden" name="siteId" value={siteId} />
                <div className="flex flex-col gap-2 sm:flex-row">
                  <label htmlFor="hook-url" className="sr-only">Webhook URL</label>
                  <Input id="hook-url" name="url" placeholder="https://hooks.zapier.com/..." />
                  <SubmitButton variant="outline" pendingText="Saving…">Save webhook</SubmitButton>
                </div>
                {state.ok && (state.data as { secret?: string })?.secret && (
                  <Alert tone="warning" title="Signing secret (shown once)">
                    <code className="break-all">{(state.data as { secret: string }).secret}</code>
                    <div className="mt-2">
                      <Button type="button" size="sm" variant="outline" onClick={() => router.refresh()}>I&apos;ve copied it</Button>
                    </div>
                  </Alert>
                )}
              </>
            )}
          </ActionForm>
        )}
      </section>
    </div>
  );
}
