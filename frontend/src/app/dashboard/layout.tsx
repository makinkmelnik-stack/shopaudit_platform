"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getWorkspace, type Workspace } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Sidebar, MobileNav } from "@/components/dashboard/Sidebar";
import { Button } from "@/components/ui/Button";
import { PageLoader } from "@/components/ui/Spinner";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [workspace, setWorkspaceState] = useState<Workspace | null>(null);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  useEffect(() => {
    setWorkspaceState(getWorkspace());
  }, []);

  if (loading) return <PageLoader />;
  if (!user) return null;

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-line bg-card/80 px-5 py-3 backdrop-blur-md lg:px-8">
          <span className="min-w-0 truncate text-sm text-muted">
            Вітаємо, <b className="text-ink">{user.name || user.email}</b>
            {workspace && (
              <Link
                href="/dashboard/team"
                className="ml-3 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-600"
                title="Ви працюєте в чужому робочому просторі"
              >
                👥 {workspace.ownerName}
              </Link>
            )}
          </span>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Button variant="ghost" onClick={logout} className="h-9">
              Вийти
            </Button>
          </div>
        </header>
        <MobileNav />
        <main className="flex-1 px-5 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
