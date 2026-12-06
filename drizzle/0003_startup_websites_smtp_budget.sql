CREATE TABLE "smtp_budget" (
	"sender" text PRIMARY KEY NOT NULL,
	"next_slot" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "startups" ADD COLUMN "website" text;--> statement-breakpoint
ALTER TABLE "startups" ADD COLUMN "email_domain" text;