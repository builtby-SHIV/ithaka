CREATE TYPE "public"."match_fit" AS ENUM('strong', 'good', 'weak');--> statement-breakpoint
CREATE TABLE "matches" (
	"user_id" uuid NOT NULL,
	"startup_id" uuid NOT NULL,
	"rank" integer NOT NULL,
	"rrf" real NOT NULL,
	"semantic" real NOT NULL,
	"semantic_rank" integer NOT NULL,
	"bm25" real NOT NULL,
	"bm25_rank" integer,
	"fit" "match_fit" NOT NULL,
	"shared" text[] DEFAULT '{}' NOT NULL,
	"closest_kind" "chunk_kind",
	"closest_label" text,
	"reason" text,
	"reason_key" text,
	"computed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "matches_user_id_startup_id_pk" PRIMARY KEY("user_id","startup_id")
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "matched_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_startup_id_startups_id_fk" FOREIGN KEY ("startup_id") REFERENCES "public"."startups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "matches_user_rank_idx" ON "matches" USING btree ("user_id","rank");