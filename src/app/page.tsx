import { redirect } from "next/navigation";
import { getCurrentAccount } from "@/lib/current-user";

export default async function Home() {
  const current = await getCurrentAccount();
  if (!current) redirect("/login");
  redirect(current.profile ? "/dashboard" : "/onboarding");
}
