CREATE TYPE "public"."email_label" AS ENUM('valid', 'invalid', 'retry', 'blocked', 'unknown');--> statement-breakpoint
CREATE TABLE "founder_emails" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"founder_id" uuid NOT NULL,
	"label" "email_label" DEFAULT 'unknown' NOT NULL,
	CONSTRAINT "founder_emails_founder_email_unique" UNIQUE("founder_id","email")
);
--> statement-breakpoint
CREATE TABLE "founders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"startup_id" uuid NOT NULL,
	CONSTRAINT "founders_startup_name_unique" UNIQUE("startup_id","name")
);
--> statement-breakpoint
CREATE TABLE "startups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"tags" text[],
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "startups_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "founder_emails" ADD CONSTRAINT "founder_emails_founder_id_founders_id_fk" FOREIGN KEY ("founder_id") REFERENCES "public"."founders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "founders" ADD CONSTRAINT "founders_startup_id_startups_id_fk" FOREIGN KEY ("startup_id") REFERENCES "public"."startups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "founder_emails_founder_idx" ON "founder_emails" USING btree ("founder_id");--> statement-breakpoint
CREATE INDEX "founders_startup_idx" ON "founders" USING btree ("startup_id");