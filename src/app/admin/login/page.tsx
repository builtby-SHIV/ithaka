import { redirect } from "next/navigation";
import { SailMark } from "@/components/brand/sail-mark";
import { Card, CardContent } from "@/components/ui/card";
import { getAdmin } from "@/lib/admin/session";
import { LoginForm } from "./login-form";

export default async function AdminLoginPage() {
  if (await getAdmin()) redirect("/admin");

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10 sm:py-16">
      <div className="flex w-full max-w-[400px] flex-col gap-6">
        <p className="flex items-center gap-2 self-center font-serif text-[1.75rem] leading-none text-ink">
          <SailMark className="size-7" />
          Ithaka admin
        </p>
        <Card>
          <CardContent className="flex flex-col gap-5">
            <h1 className="text-center text-[1.375rem] leading-tight font-normal text-ink">Sign in</h1>
            <LoginForm />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
