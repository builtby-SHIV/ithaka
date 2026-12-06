"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/db";
import { admins } from "@/db/schema";
import { seedStartups, type SeedResult } from "@/db/seed/startups";
import { createAdminSession, destroyAdminSession, getAdmin } from "@/lib/admin/session";
import { adminLoginSchema } from "@/lib/admin/credentials";
import { parseSeedInput } from "@/lib/admin/seed-input";
import { seedFormSchema } from "@/lib/admin/seed-form";
import { getBoss } from "@/lib/queue/server";

const DUMMY_HASH = bcrypt.hashSync("not-a-real-admin-password", 12);

export type LoginState = { error?: string; username?: string } | undefined;

export async function adminLogin(_: LoginState, formData: FormData): Promise<LoginState> {
  const echo = z.string().catch("").parse(formData.get("username"));
  const parsed = adminLoginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { username: echo, error: parsed.error.issues[0].message };
  const { username, password } = parsed.data;

  const [admin] = await db.select().from(admins).where(eq(admins.username, username)).limit(1);
  const ok = await bcrypt.compare(password, admin?.passwordHash ?? DUMMY_HASH);
  if (!admin || !ok) return { username: echo, error: "Invalid username or password." };

  await createAdminSession(admin.id);
  redirect("/admin");
}

export async function adminLogout() {
  await destroyAdminSession();
  redirect("/admin/login");
}

export type SeedState = { error?: string; result?: SeedResult } | undefined;

export async function seedFromInput(_: SeedState, formData: FormData): Promise<SeedState> {
  if (!(await getAdmin())) return { error: "Your admin session expired. Log in again." };

  const form = seedFormSchema.safeParse(Object.fromEntries(formData));
  if (!form.success) return { error: form.error.issues[0].message };
  const { file, text } = form.data;

  const parsed = parseSeedInput(file && file.size > 0 ? await file.text() : text);
  if (!parsed.ok) return { error: parsed.error };

  const result = await seedStartups(db, parsed.startups, await getBoss());
  revalidatePath("/admin");
  return { result };
}
