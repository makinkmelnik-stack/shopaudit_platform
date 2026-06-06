"use client";

import { useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import type { User } from "@/types/api";

export default function SettingsPage() {
  const { user, refresh } = useAuth();

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">Налаштування</h1>
        <p className="text-sm text-muted">Профіль та безпека акаунту</p>
      </div>

      {user && <ProfileForm user={user} onSaved={refresh} />}
      <PasswordForm />
    </div>
  );
}

function ProfileForm({ user, onSaved }: { user: User; onSaved: () => void }) {
  const [name, setName] = useState(user.name ?? "");
  const [tg, setTg] = useState(user.telegramUsername ?? "");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    setError(null);
    setLoading(true);
    try {
      await apiFetch("/settings/profile", {
        method: "PATCH",
        body: { name, telegramUsername: tg },
      });
      setStatus("Збережено ✓");
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Помилка");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={save} className="card space-y-4 p-6">
      <h2 className="text-base font-extrabold">Профіль</h2>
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
        {status && <span className="text-sm font-medium text-emerald-600">{status}</span>}
        {error && <span className="text-sm font-medium text-red-500">{error}</span>}
      </div>
    </form>
  );
}

function PasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    setError(null);
    setLoading(true);
    try {
      await apiFetch("/settings/password", {
        method: "PATCH",
        body: { currentPassword: current, newPassword: next },
      });
      setStatus("Пароль змінено ✓");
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
      <h2 className="text-base font-extrabold">Зміна пароля</h2>
      <Input
        label="Поточний пароль"
        type="password"
        value={current}
        onChange={(e) => setCurrent(e.target.value)}
        required
      />
      <Input
        label="Новий пароль"
        type="password"
        value={next}
        onChange={(e) => setNext(e.target.value)}
        placeholder="Мінімум 8 символів"
        required
      />
      <div className="flex items-center gap-3">
        <Button type="submit" loading={loading}>
          Змінити пароль
        </Button>
        {status && <span className="text-sm font-medium text-emerald-600">{status}</span>}
        {error && <span className="text-sm font-medium text-red-500">{error}</span>}
      </div>
    </form>
  );
}
