import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { founders, startups } from "@/db/schema";
import { requireAdmin } from "@/lib/admin/session";
import { adminLogout } from "./actions";
import { SeedForm } from "./seed-form";

export default async function AdminPage() {
  const admin = await requireAdmin();

  const rows = await db
    .select({ id: startups.id, name: startups.name, founder: founders.name })
    .from(startups)
    .leftJoin(founders, eq(founders.startupId, startups.id))
    .orderBy(asc(startups.name), asc(founders.name));

  const list = new Map<string, { name: string; founders: string[] }>();
  for (const r of rows) {
    const entry = list.get(r.id) ?? { name: r.name, founders: [] };
    if (r.founder) entry.founders.push(r.founder);
    list.set(r.id, entry);
  }
  const founderCount = rows.filter((r) => r.founder).length;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 p-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Ithaka admin</h1>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-gray-600">{admin.username}</span>
          <form action={adminLogout}>
            <button className="rounded border px-3 py-1">Log out</button>
          </form>
        </div>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Import startups and founders</h2>
        <SeedForm />
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">
          Startups ({list.size}) · Founders ({founderCount})
        </h2>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b">
              <th className="py-1 pr-4">Startup</th>
              <th className="py-1">Founders</th>
            </tr>
          </thead>
          <tbody>
            {[...list].map(([id, s]) => (
              <tr key={id} className="border-b align-top">
                <td className="py-1 pr-4 font-medium">{s.name}</td>
                <td className="py-1">{s.founders.join(", ") || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
