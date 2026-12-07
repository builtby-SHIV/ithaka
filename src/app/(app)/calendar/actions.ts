"use server";

import { revalidatePath } from "next/cache";
import { requireAccount } from "@/lib/current-user";
import { disconnectCalendar } from "@/lib/google-calendar";

export async function disconnect() {
  const { account } = await requireAccount();
  await disconnectCalendar(account.id);
  revalidatePath("/calendar");
}
