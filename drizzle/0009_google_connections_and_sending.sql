CREATE TABLE "google_connections" (
	"account_id" uuid PRIMARY KEY NOT NULL,
	"google_email" text,
	"refresh_token" text NOT NULL,
	"scopes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "email_drafts" ADD COLUMN "sent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "email_drafts" ADD COLUMN "sent_to" text;--> statement-breakpoint
ALTER TABLE "email_drafts" ADD COLUMN "sent_from" text;--> statement-breakpoint
ALTER TABLE "email_drafts" ADD COLUMN "gmail_message_id" text;--> statement-breakpoint
ALTER TABLE "google_connections" ADD CONSTRAINT "google_connections_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;