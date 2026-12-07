import { cookies } from "next/headers";
import { AppSidebar } from "@/components/app-sidebar";
import { SIDEBAR_COOKIE } from "@/lib/sidebar";
import { requireAccount } from "@/lib/current-user";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const [{ account }, jar] = await Promise.all([requireAccount(), cookies()]);
  const collapsed = jar.get(SIDEBAR_COOKIE)?.value === "collapsed";

  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <AppSidebar
        account={{ name: account.name, email: account.email }}
        initialCollapsed={collapsed}
      />
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
