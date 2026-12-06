import { pgTable, pgEnum, text, timestamp, uuid, index, unique } from "drizzle-orm/pg-core";

export const accounts = pgTable("accounts", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name"),
  passwordHash: text("password_hash"),
  googleId: text("google_id").unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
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
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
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
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const startups = pgTable("startups", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  description: text("description"),
  tags: text("tags").array(),
  website: text("website"),
  emailDomain: text("email_domain"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const founders = pgTable(
  "founders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    startupId: uuid("startup_id")
      .notNull()
      .references(() => startups.id, { onDelete: "cascade" }),
  },
  (t) => [unique("founders_startup_name_unique").on(t.startupId, t.name), index("founders_startup_idx").on(t.startupId)],
);

export const emailLabel = pgEnum("email_label", ["valid", "invalid", "retry", "blocked", "unknown"]);

export const founderEmails = pgTable(
  "founder_emails",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    founderId: uuid("founder_id")
      .notNull()
      .references(() => founders.id, { onDelete: "cascade" }),
    label: emailLabel("label").notNull().default("unknown"),
  },
  (t) => [unique("founder_emails_founder_email_unique").on(t.founderId, t.email), index("founder_emails_founder_idx").on(t.founderId)],
);

export const smtpBudget = pgTable("smtp_budget", {
  sender: text("sender").primaryKey(),
  nextSlot: timestamp("next_slot", { withTimezone: true }).notNull().defaultNow(),
});

export type Account = typeof accounts.$inferSelect;
export type User = typeof users.$inferSelect;
export type Experience = typeof experiences.$inferSelect;
export type Project = typeof projects.$inferSelect;
export type Admin = typeof admins.$inferSelect;
export type Startup = typeof startups.$inferSelect;
export type Founder = typeof founders.$inferSelect;
export type FounderEmail = typeof founderEmails.$inferSelect;
export type EmailLabel = (typeof emailLabel.enumValues)[number];
