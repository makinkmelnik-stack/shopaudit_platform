"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { AuthShell } from "@/components/auth/AuthShell";

function passwordStrength(pw: string): { score: number; label: string; color: string } {
  if (!pw) return { score: 0, label: "", color: "" };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { score, label: "Слабкий", color: "#ef4444" };
  if (score <= 3) return { score, label: "Середній", color: "#f59e0b" };
  return { score, label: "Надійний", color: "#10b981" };
}

export default function RegisterPage() {
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const strength = passwordStrength(password);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length > 0 && password.length < 8) {
      setError("Пароль мінімум 8 символів");
      return;
    }
    setLoading(true);
    try {
      await register(email, password, name.trim() || undefined);
    } catch (err) {
      if (err instanceof ApiError) {
        const details = err.details as Record<string, string[]> | undefined;
        const firstMsg = details && Object.values(details).flat()[0];
        setError(firstMsg || err.message);
      } else {
        setError("Помилка реєстрації");
      }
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
        <div>
          <Input
            label="Пароль"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Мінімум 8 символів"
            required
            minLength={8}
          />
          {password.length > 0 && (
            <div className="mt-2">
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <div
                    key={n}
                    className="h-1 flex-1 rounded-full transition-all duration-300"
                    style={{
                      backgroundColor: n <= strength.score ? strength.color : "rgba(255,255,255,.1)",
                    }}
                  />
                ))}
              </div>
              <p className="mt-1 text-xs font-semibold" style={{ color: strength.color }}>
                {strength.label}
              </p>
            </div>
          )}
        </div>
        {error && <p className="text-sm font-medium text-red-500">{error}</p>}
        <Button type="submit" loading={loading} className="w-full">
          Створити акаунт
        </Button>
      </form>
      <p className="mt-5 text-center text-sm" style={{ color: "#858580" }}>
        Вже є акаунт?{" "}
        <Link href="/login" className="font-semibold" style={{ color: "#CBFF47" }}>
          Увійти
        </Link>
      </p>
    </AuthShell>
  );
}
