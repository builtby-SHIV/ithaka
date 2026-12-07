"use server";

import { revalidatePath } from "next/cache";
import { requireAccount } from "@/lib/current-user";
import { disconnectGoogle } from "@/lib/google/oauth";

export async function disconnect() {
  const { account } = await requireAccount();
  await disconnectGoogle(account.id);
  revalidatePath("/calendar");
  revalidatePath("/drafts", "layout");
}
