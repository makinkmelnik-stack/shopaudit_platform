"use client";

import { useCallback, useEffect, useState } from "react";
import {
  apiFetch,
  ApiError,
  getWorkspace,
  setWorkspace,
  clearWorkspace,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn, formatDate } from "@/lib/utils";
import { roleToPlanId, planHasTeam } from "@/lib/plans";
import { Button } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Upsell } from "@/components/ui/Upsell";
import { SkeletonTableRows } from "@/components/ui/Spinner";
import type { TeamMember, TeamMembership, TeamRole } from "@/types/api";

const ROLE_OPTIONS = [
  { value: "VIEWER", label: "Перегляд" },
  { value: "EDITOR", label: "Редагування" },
];

const ROLE_LABELS: Record<TeamRole, string> = {
  VIEWER: "Перегляд",
  EDITOR: "Редагування",
};

export default function TeamPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold">Команда</h1>
        <p className="text-sm text-muted">
          Спільна робота над магазинами: запрошення, ролі та робочі простори
        </p>
      </div>

      <CurrentWorkspaceBanner />
      <MyTeamSection />
      <MembershipsSection />
    </div>
  );
}

// ── Active foreign workspace indicator ───────────────────────────────────────

function CurrentWorkspaceBanner() {
  const [ws, setWs] = useState(getWorkspace());
  if (!ws) return null;

  return (
    <div className="card flex flex-wrap items-center justify-between gap-3 border-brand-500 p-5 ring-2 ring-brand-500/15">
      <p className="text-sm">
        Ви працюєте в просторі <b>{ws.ownerName}</b>
      </p>
      <Button
        variant="soft"
        className="h-9"
        onClick={() => {
          clearWorkspace();
          setWs(null);
          window.location.href = "/dashboard";
        }}
      >
        Повернутися до свого простору
      </Button>
    </div>
  );
}

// ── Owner side: my team ──────────────────────────────────────────────────────

function MyTeamSection() {
  const { user } = useAuth();
  const allowed = user ? planHasTeam(roleToPlanId(user.role)) : false;

  const [members, setMembers] = useState<TeamMember[] | null>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<TeamRole>("VIEWER");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [memberToRemove, setMemberToRemove] = useState<TeamMember | null>(null);

  const load = useCallback(async () => {
    try {
      const { members } = await apiFetch<{ members: TeamMember[] }>("/team");
      setMembers(members);
    } catch (e) {
      setMembers([]);
      setError(e instanceof ApiError ? e.message : "Не вдалося завантажити команду");
    }
  }, []);

  useEffect(() => {
    if (allowed) void load();
  }, [allowed, load]);

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await apiFetch("/team", { method: "POST", body: { email, role } });
      setEmail("");
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Помилка запрошення");
    } finally {
      setBusy(false);
    }
  }

  async function changeRole(m: TeamMember, newRole: TeamRole) {
    await apiFetch(`/team/${m.id}`, { method: "PATCH", body: { role: newRole } });
    await load();
  }

  async function confirmRemove(m: TeamMember) {
    await apiFetch(`/team/${m.id}`, { method: "DELETE" });
    setMemberToRemove(null);
    await load();
  }

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-extrabold">Моя команда</h2>

      {!allowed ? (
        <Upsell compact description="Запрошення учасників і ролі команди — у тарифі Premium." />
      ) : (
        <>
          <form onSubmit={invite} className="card flex flex-wrap items-end gap-3 p-5">
            <div className="min-w-[220px] flex-1">
              <Input
                label="Email учасника"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="colleague@agency.com"
                required
              />
            </div>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-ink">Роль</span>
              <Select
                options={ROLE_OPTIONS}
                value={role}
                onChange={(e) => setRole(e.target.value as TeamRole)}
              />
            </label>
            <Button type="submit" loading={busy} className="h-11">
              Запросити
            </Button>
            {error && <p className="w-full text-sm font-medium text-red-500">{error}</p>}
          </form>

          {members === null ? (
            <SkeletonTableRows rows={3} cols={4} />
          ) : members.length === 0 ? (
            <div className="card p-5 text-sm text-muted">
              Учасників ще немає. Запросіть колег — вони отримають доступ до ваших магазинів
              і аудитів після прийняття запрошення.
            </div>
          ) : (
            <div className="card divide-y divide-line overflow-hidden">
              {members.map((m) => (
                <div key={m.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {m.member?.name || m.email}
                    </p>
                    <p className="truncate text-xs text-muted">
                      {m.email} · запрошено {formatDate(m.createdAt)}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1 text-xs font-bold",
                      m.status === "ACTIVE"
                        ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
                        : "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400"
                    )}
                  >
                    {m.status === "ACTIVE" ? "Активний" : "Очікує"}
                  </span>
                  <Select
                    options={ROLE_OPTIONS}
                    value={m.role}
                    onChange={(e) => changeRole(m, e.target.value as TeamRole)}
                    className="h-9"
                  />
                  <button
                    onClick={() => setMemberToRemove(m)}
                    className="rounded-lg px-2.5 py-1 text-xs font-semibold text-red-500 hover:bg-red-50 dark:hover:bg-red-500/15"
                  >
                    Видалити
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
      <ConfirmModal
        open={memberToRemove !== null}
        title="Видалити учасника"
        message={`Видалити ${memberToRemove?.email} з команди?`}
        confirmLabel="Видалити"
        dangerous
        onClose={() => setMemberToRemove(null)}
        onConfirm={() => { if (memberToRemove) void confirmRemove(memberToRemove); }}
      />
    </section>
  );
}

// ── Member side: workspaces I belong to ──────────────────────────────────────

function MembershipsSection() {
  const [memberships, setMemberships] = useState<TeamMembership[] | null>(null);
  const [membershipToLeave, setMembershipToLeave] = useState<TeamMembership | null>(null);

  const load = useCallback(async () => {
    try {
      const { memberships } = await apiFetch<{ memberships: TeamMembership[] }>(
        "/team/memberships"
      );
      setMemberships(memberships);
    } catch {
      setMemberships([]); // hidden section — fail quietly
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function accept(m: TeamMembership) {
    await apiFetch(`/team/memberships/${m.id}/accept`, { method: "POST" });
    await load();
  }

  async function confirmLeave(m: TeamMembership) {
    await apiFetch(`/team/memberships/${m.id}`, { method: "DELETE" });
    setMembershipToLeave(null);
    await load();
  }

  function enter(m: TeamMembership) {
    setWorkspace({
      ownerId: m.owner.id,
      ownerName: m.owner.name || m.owner.email,
    });
    window.location.href = "/dashboard";
  }

  if (memberships === null) return null;
  if (memberships.length === 0) return null;

  const leaveVerb = membershipToLeave?.status === "PENDING" ? "Відхилити запрошення" : "Вийти з команди";

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-extrabold">Мої команди</h2>
      <div className="card divide-y divide-line overflow-hidden">
        {memberships.map((m) => (
          <div key={m.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {m.owner.name || m.owner.email}
              </p>
              <p className="truncate text-xs text-muted">
                Роль: {ROLE_LABELS[m.role]} · {m.owner.email}
              </p>
            </div>
            {m.status === "PENDING" ? (
              <>
                <Button variant="soft" className="h-9" onClick={() => accept(m)}>
                  Прийняти
                </Button>
                <button
                  onClick={() => setMembershipToLeave(m)}
                  className="rounded-lg px-2.5 py-1 text-xs font-semibold text-muted hover:bg-surface"
                >
                  Відхилити
                </button>
              </>
            ) : (
              <>
                <Button variant="soft" className="h-9" onClick={() => enter(m)}>
                  Перейти →
                </Button>
                <button
                  onClick={() => setMembershipToLeave(m)}
                  className="rounded-lg px-2.5 py-1 text-xs font-semibold text-red-500 hover:bg-red-50 dark:hover:bg-red-500/15"
                >
                  Вийти
                </button>
              </>
            )}
          </div>
        ))}
      </div>
      <ConfirmModal
        open={membershipToLeave !== null}
        title={leaveVerb}
        message={`${leaveVerb} команди ${membershipToLeave?.owner.name || membershipToLeave?.owner.email}?`}
        confirmLabel={leaveVerb}
        dangerous
        onClose={() => setMembershipToLeave(null)}
        onConfirm={() => { if (membershipToLeave) void confirmLeave(membershipToLeave); }}
      />
    </section>
  );
}
