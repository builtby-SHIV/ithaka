CREATE EXTENSION IF NOT EXISTS vector;--> statement-breakpoint
CREATE TYPE "public"."chunk_kind" AS ENUM('profile', 'experience', 'project');--> statement-breakpoint
CREATE TYPE "public"."tag_kind" AS ENUM('tech', 'domain', 'work');--> statement-breakpoint
CREATE TABLE "candidate_tags" (
	"user_id" uuid NOT NULL,
	"tag" text NOT NULL,
	"kind" "tag_kind" NOT NULL,
	"weight" real NOT NULL,
	CONSTRAINT "candidate_tags_user_id_tag_pk" PRIMARY KEY("user_id","tag")
);
--> statement-breakpoint
CREATE TABLE "profile_chunks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"kind" "chunk_kind" NOT NULL,
	"text" text NOT NULL,
	"embedding" vector(768) NOT NULL,
	"model" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "startup_tags" (
	"startup_id" uuid NOT NULL,
	"tag" text NOT NULL,
	"kind" "tag_kind" NOT NULL,
	"weight" real NOT NULL,
	CONSTRAINT "startup_tags_startup_id_tag_pk" PRIMARY KEY("startup_id","tag")
);
--> statement-breakpoint
ALTER TABLE "startups" ADD COLUMN "embedding" vector(768);--> statement-breakpoint
ALTER TABLE "startups" ADD COLUMN "embedding_model" text;--> statement-breakpoint
ALTER TABLE "startups" ADD COLUMN "indexed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "indexed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "candidate_tags" ADD CONSTRAINT "candidate_tags_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_chunks" ADD CONSTRAINT "profile_chunks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "startup_tags" ADD CONSTRAINT "startup_tags_startup_id_startups_id_fk" FOREIGN KEY ("startup_id") REFERENCES "public"."startups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "profile_chunks_user_idx" ON "profile_chunks" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "startup_tags_tag_idx" ON "startup_tags" USING btree ("tag");