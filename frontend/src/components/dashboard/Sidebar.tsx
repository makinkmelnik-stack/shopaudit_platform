"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { roleToPlanId, PLAN_BY_ID } from "@/lib/plans";

const NAV_GROUPS = [
  {
    label: "Головне",
    items: [
      { href: "/dashboard", label: "Огляд", icon: "M3 12l9-9 9 9M5 10v10h14V10" },
      { href: "/dashboard/stores", label: "Магазини", icon: "M3 9l1-5h16l1 5M5 9v11h14V9M9 20v-6h6v6" },
      { href: "/dashboard/audits", label: "Аудити", icon: "M9 11l3 3 8-8M4 12v7a1 1 0 001 1h14" },
    ],
  },
  {
    label: "Інструменти",
    items: [
      { href: "/dashboard/monitoring", label: "Моніторинг", icon: "M3 12h4l2 6 4-14 2 8h6" },
      { href: "/dashboard/integrations", label: "Інтеграції", icon: "M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.5 1.5M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.5-1.5" },
      { href: "/dashboard/api", label: "API", icon: "M8 9l-4 3 4 3M16 9l4 3-4 3M13 5l-2 14" },
    ],
  },
  {
    label: "Акаунт",
    items: [
      { href: "/dashboard/team", label: "Команда", icon: "M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" },
      { href: "/dashboard/billing", label: "Тарифи", icon: "M3 7h18M3 7v10a1 1 0 001 1h16a1 1 0 001-1V7M3 7l2-3h14l2 3M7 13h4" },
      { href: "/dashboard/settings", label: "Налаштування", icon: "M12 15a3 3 0 100-6 3 3 0 000 6zM19 12a7 7 0 00-.1-1l2-1.5-2-3.5-2.4 1a7 7 0 00-1.7-1L14.5 3h-5l-.3 2.5a7 7 0 00-1.7 1l-2.4-1-2 3.5L3.1 11a7 7 0 000 2l-2 1.5 2 3.5 2.4-1a7 7 0 001.7 1l.3 2.5h5l.3-2.5a7 7 0 001.7-1l2.4 1 2-3.5-2-1.5a7 7 0 00.1-1z" },
    ],
  },
];

function Logo() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2.5 px-6 py-5" style={{ textDecoration: "none" }}>
      <span
        style={{
          width: 12, height: 12,
          borderRadius: "50%",
          background: "#CBFF47",
          flexShrink: 0,
          display: "inline-block",
          boxShadow: "0 0 8px #CBFF47, 0 0 16px rgba(203,255,71,0.35)",
        }}
      />
      <b className="text-lg font-extrabold tracking-tight">SellFix</b>
    </Link>
  );
}

/** Horizontal scrollable nav for <lg screens (the sidebar is hidden there). */
export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Основна навігація"
      className="flex gap-1 overflow-x-auto border-b border-line bg-card px-3 py-2 lg:hidden"
    >
      {NAV_GROUPS.flatMap((g) => g.items).map((item) => {
        const active =
          item.href === "/dashboard"
            ? pathname === item.href
            : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex-none rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200",
              active
                ? "bg-brand-50 text-ink shadow-[inset_0_0_0_1.5px_#CBFF47]"
                : "text-muted hover:bg-surface hover:text-ink"
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const { user } = useAuth();
  const planName = user ? PLAN_BY_ID[roleToPlanId(user.role)].name : "Free";
  const initial = (user?.name || user?.email || "?")[0]?.toUpperCase();

  return (
    <aside className="hidden w-60 flex-none border-r border-line bg-card lg:flex lg:flex-col">
      <Logo />

      <nav className="flex-1 overflow-y-auto px-3 py-1" aria-label="Бічна навігація">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="mb-3">
            <p className="mb-1 px-3 text-[11px] font-bold uppercase tracking-widest text-muted/80">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active =
                  item.href === "/dashboard"
                    ? pathname === item.href
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
                      active
                        ? "bg-brand-50 text-ink shadow-[inset_3px_0_0_#CBFF47]"
                        : "text-muted hover:bg-surface hover:text-ink"
                    )}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className={cn(
                        "h-[18px] w-[18px] flex-shrink-0 transition-colors duration-200",
                        active ? "text-brand-600" : "text-muted"
                      )}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d={item.icon} />
                    </svg>
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}

        {user?.role === "ADMIN" && (
          <Link
            href="/dashboard/settings"
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-muted transition hover:text-ink"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-[18px] w-[18px] flex-shrink-0" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 18l2-8 5 4 4-9 4 9 5-4 2 8H3z" />
            </svg>
            Адмін
          </Link>
        )}
      </nav>

      {/* User / plan */}
      <div className="border-t border-line px-3 py-3">
        <Link
          href="/dashboard/settings"
          className="group flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-surface"
        >
          <div
            className="grid h-9 w-9 flex-none place-items-center rounded-full text-sm font-bold text-on-lime transition-transform duration-200 group-hover:scale-105"
            style={{ background: "#CBFF47" }}
          >
            {initial}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{user?.name || "Користувач"}</p>
            <p className="truncate text-xs font-semibold text-brand-600">{planName}</p>
          </div>
        </Link>
      </div>
    </aside>
  );
}
