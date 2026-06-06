import Link from "next/link";
import { DomainTicker } from "@/components/landing/DomainTicker";
import { QuickAuditWidget } from "@/components/landing/QuickAuditWidget";

export default function LandingPage() {
  return (
    <>
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-line/60 bg-surface/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-gradient-to-br from-brand-500 to-brand-700 shadow-[0_6px_16px_-6px_rgba(37,99,235,.55)]">
              <ShieldIcon className="h-5 w-5 text-white" />
            </span>
            <b className="text-lg font-extrabold tracking-tight">ShopAudit</b>
          </div>
          <nav className="flex items-center gap-3">
            <Link href="/login" className="hidden px-3 text-sm font-semibold text-muted hover:text-ink sm:block">
              Увійти
            </Link>
            <Link href="/register" className="btn-primary h-10 px-5 text-sm">
              Реєстрація
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <main>
        <section className="relative mx-auto max-w-[760px] px-5 pb-20 pt-10 text-center">
          <div className="pointer-events-none absolute left-1/2 top-0 -z-0 h-72 w-[420px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(59,130,246,.16),transparent_68%)]" />
          <div className="relative z-10">
            <div className="mx-auto mb-6 grid h-20 w-20 animate-fadeUp place-items-center rounded-[22px] bg-gradient-to-br from-brand-500 to-brand-700 shadow-[0_20px_40px_-16px_rgba(37,99,235,.55)]">
              <ShieldCheck className="h-10 w-10 text-white" />
            </div>
            <h1 className="animate-fadeUp text-3xl font-extrabold tracking-tight sm:text-5xl">
              Аудит вашого сайту
            </h1>
            <p className="mt-3 animate-fadeUp text-base text-muted sm:text-lg">
              Швидко перевіримо SEO та технічні параметри
            </p>

            <DomainTicker />
            <QuickAuditWidget />

            {/* Report preview / Telegram */}
            <ReportTeaser />
          </div>
        </section>
      </main>

      <footer className="border-t border-line/60 py-8 text-center text-sm text-muted">
        © {new Date().getFullYear()} ShopAudit · Аудит інтернет-магазинів
      </footer>
    </>
  );
}

function ReportTeaser() {
  return (
    <div className="card mt-9 animate-fadeUp p-6 text-left sm:p-7">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 flex-none place-items-center rounded-xl bg-brand-50 text-brand-600">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
            <path d="M14 3v5h5M9 13h6M9 17h6" />
          </svg>
        </span>
        <h3 className="text-base font-extrabold">Звіт буде готовий одразу після перевірки</h3>
      </div>
      <ul className="mt-4 space-y-2.5">
        {[
          "Оцінка сайту за ключовими параметрами",
          "Список усіх знайдених проблем",
          "Рекомендації щодо виправлення",
          "Надсилання звіту у Telegram",
        ].map((t) => (
          <li key={t} className="relative pl-5 text-sm text-slate-600">
            <span className="absolute left-0 top-2 h-1.5 w-1.5 rounded-full bg-brand-600" />
            {t}
          </li>
        ))}
      </ul>
      <div className="mt-5 flex items-center gap-3 rounded-xl bg-brand-50/60 px-4 py-3">
        <TelegramIcon className="h-5 w-5 flex-none text-brand-600" />
        <p className="text-sm text-slate-600">
          Зареєструйтесь, щоб зберігати звіти та надсилати їх у Telegram
        </p>
      </div>
    </div>
  );
}

function ShieldIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path d="M12 2 4 5v6c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10V5l-8-3Z" fill="currentColor" opacity=".25" />
      <path d="M8.4 12.2 11 14.8l4.6-5.2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function ShieldCheck({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path d="M12 2 4 5v6c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10V5l-8-3Z" fill="rgba(255,255,255,.16)" />
      <path d="M8.2 12.2 11 15l4.8-5.4" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function TelegramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M21.7 3.3 2.9 10.6c-1.1.4-1 1.3-.2 1.6l4.8 1.5 1.8 5.7c.2.6.1.9.8.9.5 0 .7-.2 1-.5l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8L22.9 4.5c.3-1.2-.5-1.7-1.2-1.2Z" />
    </svg>
  );
}
