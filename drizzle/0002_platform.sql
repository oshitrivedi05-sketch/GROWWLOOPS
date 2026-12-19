ALTER TYPE "public"."plan" ADD VALUE 'free' BEFORE 'trial';--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	"window_start" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "usage_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ai_prompt_runs" ADD COLUMN "provider_model" text;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "content_markdown" text;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "outline" jsonb;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "generated_by" text;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "external_id" text;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "publish_target" text;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "publish_error" text;--> statement-breakpoint
ALTER TABLE "audits" ADD COLUMN "url" text;--> statement-breakpoint
ALTER TABLE "audits" ADD COLUMN "report" jsonb;--> statement-breakpoint
ALTER TABLE "audits" ADD COLUMN "error" text;--> statement-breakpoint
ALTER TABLE "backlinks" ADD COLUMN "last_checked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "backlinks" ADD COLUMN "last_http_status" integer;--> statement-breakpoint
ALTER TABLE "backlinks" ADD COLUMN "check_detail" text;--> statement-breakpoint
ALTER TABLE "backlinks" ADD COLUMN "notes" text;--> statement-breakpoint
ALTER TABLE "keywords" ADD COLUMN "source" text DEFAULT 'manual' NOT NULL;--> statement-breakpoint
ALTER TABLE "keywords" ADD COLUMN "metrics_source" text;--> statement-breakpoint
ALTER TABLE "keywords" ADD COLUMN "metrics_updated_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "keywords" ADD COLUMN "intent_source" text;--> statement-breakpoint
ALTER TABLE "keywords" ADD COLUMN "notes" text;--> statement-breakpoint
ALTER TABLE "workspaces" ADD COLUMN "subscription_status" text;--> statement-breakpoint
ALTER TABLE "workspaces" ADD COLUMN "billing_interval" text;--> statement-breakpoint
ALTER TABLE "workspaces" ADD COLUMN "current_period_end" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "workspaces" ADD COLUMN "cancel_at_period_end" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "usage_events" ADD CONSTRAINT "usage_events_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "usage_workspace_kind_time" ON "usage_events" USING btree ("workspace_id","kind","created_at");