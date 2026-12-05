import Link from "next/link";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { experiences, projects } from "@/db/schema";
import { requireAccount } from "@/lib/current-user";
import { logout } from "../login/actions";

export default async function DashboardPage() {
  const { account, profile } = await requireAccount();
  if (!profile) redirect("/onboarding");

  const [exps, projs] = await Promise.all([
    db.select().from(experiences).where(eq(experiences.userId, account.id)),
    db.select().from(projects).where(eq(projects.userId, account.id)),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Ithaka</h1>
        <div className="flex items-center gap-3">
          <Link href="/onboarding" className="text-sm underline">
            Edit profile
          </Link>
          <form action={logout}>
            <button className="rounded border px-3 py-1 text-sm">Log out</button>
          </form>
        </div>
      </header>

      <section>
        <h2 className="text-lg font-semibold">{profile.name}</h2>
        <p className="text-sm text-gray-600">
          {profile.role} · {profile.city}, {profile.country} · {profile.email}
        </p>
        <p className="text-sm text-gray-600">{profile.education}</p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Experience ({exps.length})</h2>
        {exps.map((e) => (
          <div key={e.id} className="rounded border p-3 text-sm">
            <p className="font-medium">
              {e.role ?? "—"} @ {e.company ?? "—"}
            </p>
            <p className="whitespace-pre-wrap text-gray-700">{e.description}</p>
            <p className="mt-1 text-xs text-gray-500">Summary: {e.summary ?? "pending (Ollama)"}</p>
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Projects ({projs.length})</h2>
        {projs.map((p) => (
          <div key={p.id} className="rounded border p-3 text-sm">
            <p className="font-medium">
              {p.name ?? "—"} {p.techStack && <span className="font-normal text-gray-500">· {p.techStack}</span>}
            </p>
            <p className="whitespace-pre-wrap text-gray-700">{p.description}</p>
            <p className="mt-1 text-xs text-gray-500">Summary: {p.summary ?? "pending (Ollama)"}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
