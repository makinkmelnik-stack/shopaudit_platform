"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { passwordStrength } from "@/lib/utils";
import { roleToPlanId, planHasWhiteLabel } from "@/lib/plans";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import type { Branding, User } from "@/types/api";

export default function SettingsPage() {
  const { user, refresh } = useAuth();
  const hasWhiteLabel = user ? planHasWhiteLabel(roleToPlanId(user.role)) : false;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold">Налаштування</h1>
        <p className="text-sm text-muted">Профіль, безпека та бренд</p>
      </div>

      {user && <ProfileForm user={user} onSaved={refresh} />}
      <PasswordForm />
      <WhiteLabelForm allowed={hasWhiteLabel} />
    </div>
  );
}

function WhiteLabelForm({ allowed }: { allowed: boolean }) {
  const [brandName, setBrandName] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [color, setColor] = useState("#2563eb");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!allowed) return;
    apiFetch<{ branding: Branding | null }>("/branding").then(({ branding }) => {
      if (branding) {
        setBrandName(branding.brandName);
        setLogoUrl(branding.logoUrl ?? "");
        setColor(branding.color ?? "#2563eb");
      }
    });
  }, [allowed]);

  if (!allowed) {
    return (
      <div className="card flex flex-wrap items-center justify-between gap-3 p-6">
        <div>
          <h2 className="text-lg font-extrabold">White-label</h2>
          <p className="mt-1 text-sm text-muted">
            Власний бренд у звітах для клієнтів — у тарифі Premium.
          </p>
        </div>
        <Link href="/dashboard/billing" className="btn-soft h-9 px-5 text-sm">
          Тарифи
        </Link>
      </div>
    );
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await apiFetch("/branding", {
        method: "PUT",
        body: { brandName, logoUrl: logoUrl || "", color: color || "" },
      });
      toast.success("Бренд збережено");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Помилка");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={save} className="card space-y-4 p-6">
      <div>
        <h2 className="text-lg font-extrabold">White-label</h2>
        <p className="mt-0.5 text-sm text-muted">
          Бренд показується у публічних звітах за посиланням і в Telegram-звітах.
        </p>
      </div>
      <Input
        label="Назва бренду"
        value={brandName}
        onChange={(e) => setBrandName(e.target.value)}
        placeholder="Моя агенція"
        required
      />
      <Input
        label="URL лого (необов'язково)"
        type="url"
        value={logoUrl}
        onChange={(e) => setLogoUrl(e.target.value)}
        placeholder="https://agency.com/logo.png"
      />
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold text-ink">Акцентний колір</span>
        <div className="flex items-center gap-3">
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="h-11 w-14 cursor-pointer rounded-lg border border-line bg-card"
            aria-label="Акцентний колір"
          />
          <Input
            value={color}
            onChange={(e) => setColor(e.target.value)}
            placeholder="#2563eb"
            className="max-w-[140px]"
          />
          <span
            className="rounded-full px-3 py-1 text-xs font-bold text-white"
            style={{ backgroundColor: /^#[0-9a-fA-F]{6}$/.test(color) ? color : "#2563eb" }}
          >
            {brandName || "Бренд"}
          </span>
        </div>
      </label>
      <div className="flex items-center gap-3">
        <Button type="submit" loading={loading}>
          Зберегти бренд
        </Button>
        {error && <span className="text-sm font-medium text-red-500">{error}</span>}
      </div>
    </form>
  );
}

function ProfileForm({ user, onSaved }: { user: User; onSaved: () => void }) {
  const [name, setName] = useState(user.name ?? "");
  const [tg, setTg] = useState(user.telegramUsername ?? "");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await apiFetch("/settings/profile", {
        method: "PATCH",
        body: { name, telegramUsername: tg },
      });
      toast.success("Профіль збережено");
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Помилка");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={save} className="card space-y-4 p-6">
      <h2 className="text-lg font-extrabold">Профіль</h2>
      <Input label="Email" value={user.email} disabled />
      <Input label="Ім'я" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ваше ім'я" />
      <Input
        label="Telegram username"
        value={tg}
        onChange={(e) => setTg(e.target.value)}
        placeholder="@username"
      />
      <div className="flex items-center gap-3">
        <Button type="submit" loading={loading}>
          Зберегти
        </Button>
        {error && <span className="text-sm font-medium text-red-500">{error}</span>}
      </div>
    </form>
  );
}

function PasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await apiFetch("/settings/password", {
        method: "PATCH",
        body: { currentPassword: current, newPassword: next },
      });
      toast.success("Пароль змінено");
      setCurrent("");
      setNext("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Помилка");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={save} className="card space-y-4 p-6">
      <h2 className="text-lg font-extrabold">Зміна пароля</h2>
      <Input
        label="Поточний пароль"
        type="password"
        value={current}
        onChange={(e) => setCurrent(e.target.value)}
        required
      />
      <div>
        <Input
          label="Новий пароль"
          type="password"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          placeholder="Мінімум 8 символів"
          required
        />
        {next.length > 0 && (() => {
          const s = passwordStrength(next);
          return (
            <div className="mt-2">
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <div
                    key={n}
                    className="h-1 flex-1 rounded-full transition-all duration-300"
                    style={{ backgroundColor: n <= s.score ? s.color : "var(--color-line)" }}
                  />
                ))}
              </div>
              <p className="mt-1 text-xs font-semibold" style={{ color: s.color }}>
                {s.label}
              </p>
            </div>
          );
        })()}
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" loading={loading}>
          Змінити пароль
        </Button>
        {error && <span className="text-sm font-medium text-red-500">{error}</span>}
      </div>
    </form>
  );
}
