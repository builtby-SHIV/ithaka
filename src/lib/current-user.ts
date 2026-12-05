import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { accounts, users } from "@/db/schema";

export const getCurrentAccount = cache(async () => {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;

  const [row] = await db
    .select({ account: accounts, profile: users })
    .from(accounts)
    .leftJoin(users, eq(users.id, accounts.id))
    .where(eq(accounts.id, id))
    .limit(1);
  return row ?? null;
});

export async function requireAccount() {
  const current = await getCurrentAccount();
  if (!current) redirect("/login");
  return current;
}
