"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog } from "radix-ui";
import { SailMark } from "@/components/brand/sail-mark";
import { logout } from "@/app/login/actions";
import { cn } from "@/lib/utils";
import { SIDEBAR_COOKIE } from "@/lib/sidebar";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className="size-[18px] shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const NAV = [
  {
    href: "/dashboard",
    label: "Matches",
    icon: (
      <Icon>
        <circle cx="10" cy="10" r="7" />
        <circle cx="10" cy="10" r="3.5" />
        <circle cx="10" cy="10" r="0.6" fill="currentColor" />
      </Icon>
    ),
  },
  {
    href: "/startups",
    label: "Startups",
    icon: (
      <Icon>
        <rect x="3" y="7" width="14" height="9.5" rx="2" />
        <path d="M7.25 7V5.25a1.5 1.5 0 0 1 1.5-1.5h2.5a1.5 1.5 0 0 1 1.5 1.5V7M3 11.25h14" />
      </Icon>
    ),
  },
  {
    href: "/drafts",
    label: "Drafts",
    icon: (
      <Icon>
        <rect x="2.75" y="4.25" width="14.5" height="11.5" rx="2" />
        <path d="M3.5 5.5l6.5 5 6.5-5" />
      </Icon>
    ),
  },
  {
    href: "/calendar",
    label: "Calendar",
    icon: (
      <Icon>
        <rect x="3" y="4.25" width="14" height="12.5" rx="2" />
        <path d="M3 8.25h14M7 2.75v3M13 2.75v3" />
      </Icon>
    ),
  },
  {
    href: "/onboarding",
    label: "Profile",
    icon: (
      <Icon>
        <circle cx="10" cy="7" r="3.25" />
        <path d="M3.75 16.5c.9-3 3.4-4.5 6.25-4.5s5.35 1.5 6.25 4.5" />
      </Icon>
    ),
  },
] as const;

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

type Account = { name: string | null; email: string };

function NavList({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  return (
    <ul className="flex flex-col gap-1">
      {NAV.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              aria-label={collapsed ? item.label : undefined}
              className={cn(
                "group relative flex h-10 items-center gap-3 rounded-[10px] border px-[11px] text-[0.9375rem] transition-[background-color,border-color,color] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent",
                active
                  ? "border-line bg-white font-medium text-ink shadow-button-light"
                  : "border-transparent text-ink-muted hover:bg-neutral-soft hover:text-ink",
              )}
            >
              {item.icon}
              <span className={collapsed ? "sr-only" : "truncate"}>
                {item.label}
              </span>
              {collapsed && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute start-full z-30 ms-2 rounded-md bg-ink px-2 py-1 text-[0.75rem] font-medium whitespace-nowrap text-white opacity-0 shadow-card transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
                >
                  {item.label}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function AccountBlock({
  account,
  collapsed,
}: {
  account: Account;
  collapsed: boolean;
}) {
  const display = account.name?.trim() || account.email;
  return (
    <div
      className={cn(
        "flex flex-col gap-1 border-t border-line pt-3",
        collapsed && "items-center",
      )}
    >
      <div
        className={cn(
          "flex min-w-0 items-center gap-2.5 px-1.5 py-1",
          collapsed && "px-0",
        )}
      >
        <span
          aria-hidden="true"
          className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft text-[0.8125rem] font-medium text-accent-ink uppercase"
        >
          {display.charAt(0)}
        </span>
        {!collapsed && (
          <span className="flex min-w-0 flex-col">
            <span
              className="truncate text-[0.875rem] font-medium text-ink"
              title={display}
            >
              {display}
            </span>
            {account.name && (
              <span
                className="truncate text-[0.75rem] text-ink-faint"
                title={account.email}
              >
                {account.email}
              </span>
            )}
          </span>
        )}
      </div>
      <form action={logout}>
        <button
          type="submit"
          aria-label={collapsed ? "Log out" : undefined}
          className={cn(
            "flex h-10 w-full items-center gap-3 rounded-[10px] px-[11px] text-[0.9375rem] text-ink-muted transition-colors duration-150 hover:bg-neutral-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent",
            collapsed && "justify-center",
          )}
        >
          <Icon>
            <path d="M8 4.5H5.25A1.75 1.75 0 003.5 6.25v7.5c0 .97.78 1.75 1.75 1.75H8" />
            <path d="M12.5 13.5L16 10l-3.5-3.5M16 10H8" />
          </Icon>
          {!collapsed && "Log out"}
        </button>
      </form>
    </div>
  );
}

function Brand({ collapsed }: { collapsed: boolean }) {
  return (
    <Link
      href="/dashboard"
      className="flex h-10 items-center gap-2 rounded-md px-1.5 font-serif text-[1.375rem] leading-none text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <SailMark className="size-7" />
      <span className={collapsed ? "sr-only" : undefined}>Ithaka</span>
    </Link>
  );
}

function CollapseIcon({ collapsed }: { collapsed: boolean }) {
  return (
    <Icon>
      <rect x="3" y="3.5" width="14" height="13" rx="2" />
      <path d="M8 3.5v13" />
      <path
        d={collapsed ? "M11.5 8.5L13 10l-1.5 1.5" : "M13 8.5L11.5 10l1.5 1.5"}
      />
    </Icon>
  );
}

export function AppSidebar({
  account,
  initialCollapsed,
}: {
  account: Account;
  initialCollapsed: boolean;
}) {
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const [open, setOpen] = useState(false);

  function toggle() {
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = `${SIDEBAR_COOKIE}=${next ? "collapsed" : "expanded"}; path=/; max-age=31536000; samesite=lax`;
  }

  return (
    <>
      <aside
        aria-label="Main"
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col gap-4 border-e border-line bg-canvas p-3 md:flex",
          collapsed ? "w-[68px]" : "w-60",
        )}
      >
        <div
          className={cn(
            "flex items-center justify-between gap-2",
            collapsed && "flex-col",
          )}
        >
          <Brand collapsed={collapsed} />
          <button
            type="button"
            onClick={toggle}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            className="grid size-9 place-items-center rounded-[10px] text-ink-faint transition-colors duration-150 hover:bg-neutral-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
          >
            <CollapseIcon collapsed={collapsed} />
          </button>
        </div>
        <nav aria-label="Primary" className="flex-1">
          <NavList collapsed={collapsed} />
        </nav>
        <AccountBlock account={account} collapsed={collapsed} />
      </aside>

      <Dialog.Root open={open} onOpenChange={setOpen}>
        <div className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-canvas/85 px-4 backdrop-blur-md md:hidden">
          <Brand collapsed={false} />
          <Dialog.Trigger asChild>
            <button
              type="button"
              aria-label="Open menu"
              className="grid size-10 place-items-center rounded-[10px] text-ink-muted transition-colors duration-150 hover:bg-neutral-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
            >
              <Icon>
                <path d="M3.5 6h13M3.5 10h13M3.5 14h13" />
              </Icon>
            </button>
          </Dialog.Trigger>
        </div>
        <Dialog.Portal>
          <Dialog.Overlay className="sheet-overlay fixed inset-0 z-40 bg-ink/30 md:hidden" />
          <Dialog.Content className="sheet-panel fixed inset-y-0 start-0 z-50 flex w-[min(18rem,85vw)] flex-col gap-4 bg-canvas p-3 shadow-card outline-none md:hidden">
            <Dialog.Title className="sr-only">Menu</Dialog.Title>
            <Dialog.Description className="sr-only">
              Go to matches, drafts or your profile.
            </Dialog.Description>
            <div className="flex items-center justify-between gap-2">
              <Brand collapsed={false} />
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close menu"
                  className="grid size-10 place-items-center rounded-[10px] text-ink-muted transition-colors duration-150 hover:bg-neutral-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
                >
                  <Icon>
                    <path d="M5 5l10 10M15 5L5 15" />
                  </Icon>
                </button>
              </Dialog.Close>
            </div>
            <nav aria-label="Primary" className="flex-1">
              <NavList collapsed={false} onNavigate={() => setOpen(false)} />
            </nav>
            <AccountBlock account={account} collapsed={false} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
