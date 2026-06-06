"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { AuthShell } from "@/components/auth/AuthShell";

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Помилка входу");
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Вхід" subtitle="Увійдіть, щоб керувати аудитами">
      <form onSubmit={submit} className="space-y-4">
        <Input
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          required
        />
        <Input
          label="Пароль"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          required
        />
        {error && <p className="text-sm font-medium text-red-500">{error}</p>}
        <Button type="submit" loading={loading} className="w-full">
          Увійти
        </Button>
      </form>
      <p className="mt-5 text-center text-sm text-muted">
        Немає акаунту?{" "}
        <Link href="/register" className="font-semibold text-brand-600">
          Зареєструватися
        </Link>
      </p>
    </AuthShell>
  );
}
