CREATE TYPE "public"."email_source" AS ENUM('guess', 'github');--> statement-breakpoint
ALTER TABLE "founder_emails" ADD COLUMN "source" "email_source" DEFAULT 'guess' NOT NULL;--> statement-breakpoint
ALTER TABLE "founders" ADD COLUMN "github_login" text;--> statement-breakpoint
ALTER TABLE "founders" ADD COLUMN "github_checked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "startups" ADD COLUMN "github" text;