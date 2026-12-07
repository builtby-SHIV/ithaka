import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { founders, startups } from "@/db/schema";
import { requireAdmin } from "@/lib/admin/session";
import { AppHeader, PageShell, PageTitle } from "@/components/app-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SubmitButton } from "@/components/ui/submit-button";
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
    <>
      <AppHeader href="/admin" label="Ithaka admin">
        <span className="hidden px-2 text-[0.8125rem] text-ink-muted sm:inline">{admin.username}</span>
        <form action={adminLogout}>
          <SubmitButton variant="ghost" size="sm">
            Log out
          </SubmitButton>
        </form>
      </AppHeader>
      <PageShell>
        <PageTitle title="Startups and founders" description={`${list.size} startups · ${founderCount} founders`} />
        <Card>
          <CardHeader>
            <CardTitle>Import</CardTitle>
            <CardDescription>Upload a JSON file or paste a list. Existing entries are kept.</CardDescription>
          </CardHeader>
          <CardContent>
            <SeedForm />
          </CardContent>
        </Card>
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-[0.875rem]">
              <thead className="bg-canvas text-[0.75rem] tracking-[0.05em] text-ink-faint uppercase">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Startup
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Founders
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {list.size === 0 ? (
                  <tr>
                    <td colSpan={2} className="px-5 py-6 text-center text-ink-muted">
                      No startups yet. Import some above.
                    </td>
                  </tr>
                ) : (
                  [...list].map(([id, s]) => (
                    <tr key={id} className="align-top transition-colors hover:bg-canvas/60">
                      <td className="px-5 py-3 font-medium text-ink">{s.name}</td>
                      <td className="px-5 py-3 text-ink-muted">{s.founders.join(", ") || "None listed"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </PageShell>
    </>
  );
}
