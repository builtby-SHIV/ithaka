import {
  pgTable,
  pgEnum,
  text,
  timestamp,
  uuid,
  index,
  unique,
  primaryKey,
  real,
  vector,
  integer,
} from "drizzle-orm/pg-core";

export const EMBEDDING_DIMENSIONS = 768;

export const accounts = pgTable("accounts", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name"),
  passwordHash: text("password_hash"),
  googleId: text("google_id").unique(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const users = pgTable("users", {
  id: uuid("id")
    .primaryKey()
    .references(() => accounts.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  email: text("email").notNull(),
  role: text("role").notNull(),
  city: text("city").notNull(),
  country: text("country").notNull(),
  education: text("education").notNull(),
  indexedAt: timestamp("indexed_at", { withTimezone: true }),
  matchedAt: timestamp("matched_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const experiences = pgTable(
  "experiences",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    company: text("company"),
    role: text("role"),
    description: text("description"),
    summary: text("summary"),
  },
  (t) => [index("experiences_user_idx").on(t.userId)],
);

export const projects = pgTable(
  "projects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name"),
    techStack: text("tech_stack"),
    description: text("description"),
    summary: text("summary"),
  },
  (t) => [index("projects_user_idx").on(t.userId)],
);

export const admins = pgTable("admins", {
  id: uuid("id").primaryKey().defaultRandom(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const startups = pgTable("startups", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  description: text("description"),
  tags: text("tags").array(),
  website: text("website"),
  emailDomain: text("email_domain"),
  github: text("github"),
  embedding: vector("embedding", { dimensions: EMBEDDING_DIMENSIONS }),
  embeddingModel: text("embedding_model"),
  indexedAt: timestamp("indexed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const founders = pgTable(
  "founders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    startupId: uuid("startup_id")
      .notNull()
      .references(() => startups.id, { onDelete: "cascade" }),
    githubLogin: text("github_login"),
    githubCheckedAt: timestamp("github_checked_at", { withTimezone: true }),
  },
  (t) => [
    unique("founders_startup_name_unique").on(t.startupId, t.name),
    index("founders_startup_idx").on(t.startupId),
  ],
);

export const emailLabel = pgEnum("email_label", [
  "valid",
  "invalid",
  "retry",
  "blocked",
  "unknown",
]);
export const emailSource = pgEnum("email_source", ["guess", "github"]);

export const founderEmails = pgTable(
  "founder_emails",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    founderId: uuid("founder_id")
      .notNull()
      .references(() => founders.id, { onDelete: "cascade" }),
    label: emailLabel("label").notNull().default("unknown"),
    source: emailSource("source").notNull().default("guess"),
  },
  (t) => [
    unique("founder_emails_founder_email_unique").on(t.founderId, t.email),
    index("founder_emails_founder_idx").on(t.founderId),
  ],
);

export const tagKind = pgEnum("tag_kind", ["tech", "domain", "work"]);
export const chunkKind = pgEnum("chunk_kind", [
  "profile",
  "experience",
  "project",
]);

export const candidateTags = pgTable(
  "candidate_tags",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tag: text("tag").notNull(),
    kind: tagKind("kind").notNull(),
    weight: real("weight").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.tag] })],
);

export const startupTags = pgTable(
  "startup_tags",
  {
    startupId: uuid("startup_id")
      .notNull()
      .references(() => startups.id, { onDelete: "cascade" }),
    tag: text("tag").notNull(),
    kind: tagKind("kind").notNull(),
    weight: real("weight").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.startupId, t.tag] }),
    index("startup_tags_tag_idx").on(t.tag),
  ],
);

export const profileChunks = pgTable(
  "profile_chunks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: chunkKind("kind").notNull(),
    text: text("text").notNull(),
    embedding: vector("embedding", {
      dimensions: EMBEDDING_DIMENSIONS,
    }).notNull(),
    model: text("model").notNull(),
  },
  (t) => [index("profile_chunks_user_idx").on(t.userId)],
);

export const matchFit = pgEnum("match_fit", ["strong", "good", "weak"]);

export const matches = pgTable(
  "matches",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    startupId: uuid("startup_id")
      .notNull()
      .references(() => startups.id, { onDelete: "cascade" }),
    rank: integer("rank").notNull(),
    rrf: real("rrf").notNull(),
    semantic: real("semantic").notNull(),
    semanticRank: integer("semantic_rank").notNull(),
    bm25: real("bm25").notNull(),
    bm25Rank: integer("bm25_rank"),
    fit: matchFit("fit").notNull(),
    shared: text("shared").array().notNull().default([]),
    closestKind: chunkKind("closest_kind"),
    closestLabel: text("closest_label"),
    reason: text("reason"),
    reasonKey: text("reason_key"),
    computedAt: timestamp("computed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.startupId] }),
    index("matches_user_rank_idx").on(t.userId, t.rank),
  ],
);

export const draftGoal = pgEnum("draft_goal", [
  "join_startup",
  "role",
  "referral",
  "freelance",
  "follow_up",
]);

export const emailDrafts = pgTable(
  "email_drafts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    startupId: uuid("startup_id")
      .notNull()
      .references(() => startups.id, { onDelete: "cascade" }),
    founderId: uuid("founder_id")
      .notNull()
      .references(() => founders.id, { onDelete: "cascade" }),
    goal: draftGoal("goal").notNull(),
    role: text("role"),
    subject: text("subject").notNull(),
    body: text("body").notNull(),
    instruction: text("instruction"),
    model: text("model").notNull(),
    version: integer("version").notNull().default(1),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    sentTo: text("sent_to"),
    sentFrom: text("sent_from"),
    gmailMessageId: text("gmail_message_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("email_drafts_user_idx").on(t.userId),
    index("email_drafts_founder_idx").on(t.founderId),
  ],
);

export const smtpBudget = pgTable("smtp_budget", {
  sender: text("sender").primaryKey(),
  nextSlot: timestamp("next_slot", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Account = typeof accounts.$inferSelect;
export type User = typeof users.$inferSelect;
export type Experience = typeof experiences.$inferSelect;
export type Project = typeof projects.$inferSelect;
export type Admin = typeof admins.$inferSelect;
export type Startup = typeof startups.$inferSelect;
export type Founder = typeof founders.$inferSelect;
export const googleConnections = pgTable("google_connections", {
  accountId: uuid("account_id")
    .primaryKey()
    .references(() => accounts.id, { onDelete: "cascade" }),
  googleEmail: text("google_email"),
  refreshToken: text("refresh_token").notNull(),
  scopes: text("scopes").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type FounderEmail = typeof founderEmails.$inferSelect;
export type EmailLabel = (typeof emailLabel.enumValues)[number];
export type EmailDraft = typeof emailDrafts.$inferSelect;
export type TagKind = (typeof tagKind.enumValues)[number];
export type EmailSource = (typeof emailSource.enumValues)[number];
export type Match = typeof matches.$inferSelect;
export type MatchFit = (typeof matchFit.enumValues)[number];
export type ChunkKind = (typeof chunkKind.enumValues)[number];
