"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { AuthShell } from "@/components/auth/AuthShell";

export default function RegisterPage() {
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await register(email, password, name || undefined);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Помилка реєстрації");
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Реєстрація" subtitle="Створіть акаунт за 10 секунд">
      <form onSubmit={submit} className="space-y-4">
        <Input label="Ім'я" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ваше ім'я" />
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
          placeholder="Мінімум 8 символів"
          required
        />
        {error && <p className="text-sm font-medium text-red-500">{error}</p>}
        <Button type="submit" loading={loading} className="w-full">
          Створити акаунт
        </Button>
      </form>
      <p className="mt-5 text-center text-sm text-muted">
        Вже є акаунт?{" "}
        <Link href="/login" className="font-semibold text-brand-600">
          Увійти
        </Link>
      </p>
    </AuthShell>
  );
}
