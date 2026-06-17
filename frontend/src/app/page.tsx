import "./landing.css";
import Link from "next/link";
import type { Metadata } from "next";
import { QuickAuditWidget } from "@/components/landing/QuickAuditWidget";
import { LandingFaq } from "@/components/landing/LandingFaq";
import { LandingNav } from "@/components/landing/LandingNav";
import { PLANS as PLAN_CATALOG } from "@/lib/plans";

export const metadata: Metadata = {
  title: "SellFix — Аудит e-commerce магазинів",
  description:
    "Автоматичний аудит карток товарів. Знайдіть де ваш магазин втрачає продажі — за 5 секунд.",
};

export default function LandingPage() {
  return (
    <div className="lp min-h-screen">
      <LandingNav />
      <main>
        <LandingHero />
        <LandingServices />
        <LandingHowItWorks />
        <LandingStats />
        <LandingCases />
        <LandingPricing />
        <LandingTestimonials />
        <section id="faq" style={{ background: "#0F0F0D", padding: "96px 0" }}>
          <div className="mx-auto max-w-[1240px] px-5">
            <LandingFaq />
          </div>
        </section>
        <LandingCta />
      </main>
      <LandingFooter />
    </div>
  );
}

// ─── Hero ─────────────────────────────────────────────────────────────────────

const HERO_STATS = [
  { num: "40", suf: "+", label: "параметрів\nперевірки" },
  { num: "28", suf: "K", label: "аудитів\nвиконано" },
  { num: "23", suf: "%", label: "середнє зростання\nконверсії" },
  { num: "5",  suf: "с", label: "середній час\nповного аудиту" },
];

function LandingHero() {
  return (
    <section className="lp-hero" style={{ paddingTop: 80, paddingBottom: 0 }}>
      <div className="lp-w mx-auto px-6" style={{ maxWidth: 1240 }}>
        {/* 5/3 grid */}
        <div className="grid items-end gap-12 md:grid-cols-[5fr_3fr]">
          {/* Left: headline */}
          <div>
            <h1
              className="lp-hf"
              style={{
                fontWeight: 800,
                fontSize: "clamp(52px, 8.5vw, 116px)",
                lineHeight: 0.96,
                letterSpacing: "-.035em",
                color: "#F2F2ED",
                margin: 0,
              }}
            >
              Знаходимо<br />
              де ваш<br />
              магазин<br />
              <span style={{ color: "#CBFF47" }}>втрачає</span><br />
              продажі.
            </h1>
          </div>

          {/* Right: badge + desc + CTAs */}
          <div style={{ paddingBottom: 12 }}>
            <div className="lp-badge" style={{ marginBottom: 28 }}>
              <span className="lp-badge-dot" />
              SellFix — 2025
            </div>
            <p style={{ marginBottom: 32, fontSize: 16, fontWeight: 300, lineHeight: 1.75, color: "#858580" }}>
              Автоматичний аудит якості карток товарів. Від URL до пріоритизованого плану дій — за 5 секунд.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/register" className="lp-btn-primary">Почати аудит →</Link>
              <a href="#cases" className="lp-btn-secondary">Дивитись кейси ↓</a>
            </div>
          </div>
        </div>

        {/* Quick audit widget */}
        <div className="lp-quick-wrap">
          <p className="lp-quick-label">Перевірте прямо зараз — безкоштовно</p>
          <QuickAuditWidget />
        </div>

        {/* Stats strip */}
        <div className="lp-stats-strip">
          {HERO_STATS.map(({ num, suf, label }, i) => (
            <div key={i} className="lp-stat-cell">
              <div className="lp-stat-val">
                <span style={{ color: "#CBFF47" }}>{num}</span>{suf}
              </div>
              <div className="lp-stat-lbl">{label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Services ─────────────────────────────────────────────────────────────────

const SERVICES = [
  {
    icon: (
      <svg viewBox="0 0 28 28" fill="none" width="36" height="36">
        <circle cx="14" cy="14" r="10" stroke="currentColor" strokeWidth="1.4" />
        <path d="M14 10v4l2.5 2.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    ),
    title: "Аудит картки",
    desc: "40+ параметрів: заголовки, мета-теги, schema.org, зображення, ціна, PageSpeed, Open Graph — все за 5 секунд.",
    link: "Дізнатися більше",
  },
  {
    icon: (
      <svg viewBox="0 0 28 28" fill="none" width="36" height="36">
        <path d="M5 10h18M5 14h18M5 18h12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    ),
    title: "Моніторинг",
    desc: "Автоматичні перевірки та Telegram-сповіщення при критичних змінах: ціна, наявність, назва, мета-теги.",
    link: "Дізнатися більше",
  },
  {
    icon: (
      <svg viewBox="0 0 28 28" fill="none" width="36" height="36">
        <rect x="6" y="3" width="16" height="22" rx="2" stroke="currentColor" strokeWidth="1.4" />
        <path d="M10 9h8M10 13h8M10 17h5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    ),
    title: "PDF-звіти",
    desc: "Структурований звіт із пріоритизованими рекомендаціями — одразу до рук команди або клієнту без пояснень.",
    link: "Приклад звіту",
  },
];

function LandingServices() {
  return (
    <section id="services" style={{ background: "#0F0F0D", padding: "96px 0" }}>
      <div className="mx-auto px-6" style={{ maxWidth: 1240 }}>
        {/* Header */}
        <div className="mb-14 grid gap-6 md:grid-cols-2 md:items-end">
          <div>
            <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: ".14em", textTransform: "uppercase", color: "#A3CC38" }}>
              Що ми робимо
            </span>
            <h2
              className="lp-hf"
              style={{ marginTop: 12, fontWeight: 700, fontSize: "clamp(32px, 4.5vw, 56px)", lineHeight: 1.06, letterSpacing: "-.025em", color: "#F2F2ED" }}
            >
              Три формати<br />роботи
            </h2>
          </div>
          <p style={{ maxWidth: 360, fontSize: 17, fontWeight: 300, lineHeight: 1.8, color: "#858580" }}>
            Від одного запиту до повного контролю якості каталогу — обираєте формат, який підходить для вашого завдання.
          </p>
        </div>

        {/* Grid */}
        <div
          className="lp-svc-grid grid"
          style={{
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 1,
            background: "rgba(255,255,255,.07)",
            border: "1px solid rgba(255,255,255,.07)",
          }}
        >
          {SERVICES.map((s) => (
            <div key={s.title} className="lp-svc" style={{ position: "relative", background: "#0F0F0D", padding: "40px 32px" }}>
              <div className="lp-svc-bar" />
              <div style={{ color: "#A3CC38", marginBottom: 20 }}>{s.icon}</div>
              <h3 className="lp-hf" style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-.015em", marginBottom: 10, color: "#F2F2ED" }}>
                {s.title}
              </h3>
              <p style={{ fontSize: 14, lineHeight: 1.7, color: "#858580", marginBottom: 22 }}>{s.desc}</p>
              <span className="lp-svc-link">{s.link} <span>→</span></span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── How it works ─────────────────────────────────────────────────────────────

const STEPS = [
  { n: "01", title: "Надсилаєте URL", desc: "@SellFixBot у Telegram або через вебінтерфейс. Без реєстрацій, одразу до справи." },
  { n: "02", title: "AI аналізує", desc: "40+ параметрів за 5 секунд: HTML, schema.org, Open Graph, PageSpeed, ціна, зображення." },
  { n: "03", title: "Отримуєте звіт", desc: "Детальний результат у Telegram та PDF-звіт із пріоритизованими рекомендаціями." },
  { n: "04", title: "Дієте і ростете", desc: "Виправляєте критичні помилки першими. Налаштовуєте моніторинг. Конверсія зростає." },
];

function LandingHowItWorks() {
  return (
    <section id="how" style={{ background: "#0A0A08", padding: "96px 0" }}>
      <div className="mx-auto px-6" style={{ maxWidth: 1240 }}>
        <div style={{ marginBottom: 64 }}>
          <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: ".14em", textTransform: "uppercase", color: "#A3CC38" }}>
            Як це працює
          </span>
          <h2
            className="lp-hf"
            style={{ marginTop: 12, fontWeight: 700, fontSize: "clamp(32px, 4.5vw, 56px)", lineHeight: 1.06, letterSpacing: "-.025em", color: "#F2F2ED" }}
          >
            Від URL до рішення<br />за 4 кроки
          </h2>
        </div>

        <div
          className="lp-steps-grid grid"
          style={{
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 1,
            background: "rgba(255,255,255,.07)",
            border: "1px solid rgba(255,255,255,.07)",
          }}
        >
          {STEPS.map((s) => (
            <div key={s.n} className="lp-step" style={{ position: "relative", background: "#0A0A08", padding: "36px 28px" }}>
              <div className="lp-step-bar" />
              <div style={{ fontSize: 13, fontWeight: 600, letterSpacing: ".06em", color: "#A3CC38", marginBottom: 18 }}>→ {s.n}</div>
              <h3 className="lp-hf" style={{ fontSize: 18, fontWeight: 700, letterSpacing: "-.01em", marginBottom: 10, color: "#F2F2ED" }}>
                {s.title}
              </h3>
              <p style={{ fontSize: 14, lineHeight: 1.65, color: "#858580" }}>{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Stats ────────────────────────────────────────────────────────────────────

function LandingStats() {
  return (
    <section style={{ background: "#0F0F0D" }}>
      <div className="mx-auto px-6" style={{ maxWidth: 1240 }}>
        <div className="grid grid-cols-2 md:grid-cols-4">
          {HERO_STATS.map(({ num, suf, label }, i) => (
            <div
              key={i}
              style={{
                padding: "52px 40px",
                borderRight: i < 3 ? "1px solid rgba(255,255,255,.07)" : "none",
              }}
            >
              <div
                className="lp-hf"
                style={{ fontWeight: 800, fontSize: "clamp(44px, 5vw, 68px)", lineHeight: 1, letterSpacing: "-.04em", marginBottom: 8, color: "#F2F2ED" }}
              >
                <span style={{ color: "#CBFF47" }}>{num}</span>{suf}
              </div>
              <div style={{ fontSize: 13, color: "#464640", lineHeight: 1.45, whiteSpace: "pre-line" }}>{label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Cases ────────────────────────────────────────────────────────────────────

const CASES = [
  {
    badge: "Fashion",
    category: "E-commerce · Київ · 2025",
    title: "Магазин одягу: +31% конверсії після системного аудиту 612 карток",
    desc: "SellFix виявив системні помилки у мета-тегах і schema.org на 60% карток каталогу. Пріоритизований PDF-звіт дозволив команді виправити критичні помилки за 3 тижні.",
    metrics: [
      { val: "+31%", label: "конверсія\nпродуктових сторінок" },
      { val: "612",  label: "карток\nвиправлено" },
      { val: "3 тиж", label: "до\nрезультату" },
    ],
  },
  {
    badge: "Electronics",
    category: "Tech Retail · Харків · 2025",
    title: "Магазин техніки: 2 400 помилок у schema, +48% трафік із Google Shopping",
    desc: "Третина каталогу — невалідний structured data, якого Google ігнорував у rich results. Пакетний аудит SellFix встановив масштаб проблеми за один запит. Виправлення тривали 6 тижнів.",
    metrics: [
      { val: "2.4K",  label: "помилок\nвиявлено" },
      { val: "+48%", label: "трафік\nGoogle Shopping" },
      { val: "6 тиж", label: "до першого\nрезультату" },
    ],
  },
];

function LandingCases() {
  return (
    <section id="cases" style={{ background: "#161614", padding: "96px 0" }}>
      <div className="mx-auto px-6" style={{ maxWidth: 1240 }}>
        <div className="mb-14 flex flex-wrap items-end justify-between gap-8">
          <div>
            <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: ".14em", textTransform: "uppercase", color: "#A3CC38" }}>
              Результати
            </span>
            <h2
              className="lp-hf"
              style={{ marginTop: 12, fontWeight: 700, fontSize: "clamp(32px, 4.5vw, 56px)", lineHeight: 1.06, letterSpacing: "-.025em", color: "#F2F2ED" }}
            >
              Реальні кейси,<br />реальні цифри
            </h2>
          </div>
          <p style={{ maxWidth: 320, fontSize: 17, fontWeight: 300, lineHeight: 1.8, color: "#858580" }}>
            Не кількість перевірок, а те, що змінилося після них.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          {CASES.map((c) => (
            <article
              key={c.badge}
              className="lp-case-card grid overflow-hidden rounded-lg"
              style={{
                gridTemplateColumns: "5fr 7fr",
                border: "1px solid rgba(255,255,255,.07)",
                background: "#0A0A08",
              }}
            >
              {/* Cover */}
              <div
                className="lp-case-img relative"
                style={{ minHeight: 220, background: "#161614", position: "relative", overflow: "hidden" }}
              >
                <div style={{ position: "absolute", inset: 0, background: "linear-gradient(135deg,#0A0A08,#161614)" }} />
                <span
                  style={{
                    position: "absolute", top: 20, left: 20,
                    background: "#CBFF47", color: "#0A0A08",
                    fontSize: 10, fontWeight: 800, letterSpacing: ".12em",
                    textTransform: "uppercase", padding: "4px 12px", borderRadius: 4,
                  }}
                >
                  {c.badge}
                </span>
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", userSelect: "none" }}>
                  <span className="lp-hf" style={{ fontSize: 110, fontWeight: 800, letterSpacing: "-.06em", color: "rgba(255,255,255,.04)", lineHeight: 1 }}>
                    {c.metrics[0].val}
                  </span>
                </div>
              </div>

              {/* Body */}
              <div style={{ padding: "40px 44px" }}>
                <div style={{ marginBottom: 14, fontSize: 11, fontWeight: 600, letterSpacing: ".14em", textTransform: "uppercase", color: "#A3CC38" }}>
                  {c.category}
                </div>
                <h3
                  className="lp-hf"
                  style={{ fontWeight: 700, fontSize: "clamp(18px, 2.2vw, 24px)", lineHeight: 1.2, letterSpacing: "-.015em", marginBottom: 12, color: "#F2F2ED" }}
                >
                  {c.title}
                </h3>
                <p style={{ fontSize: 15, lineHeight: 1.72, color: "#858580", marginBottom: 28 }}>{c.desc}</p>
                <div className="flex gap-7">
                  {c.metrics.map((m) => (
                    <div key={m.val}>
                      <div className="lp-hf" style={{ fontWeight: 800, fontSize: "clamp(22px, 2.8vw, 30px)", lineHeight: 1, letterSpacing: "-.03em", color: "#CBFF47" }}>
                        {m.val}
                      </div>
                      <div style={{ marginTop: 4, fontSize: 12, lineHeight: 1.4, color: "#464640", whiteSpace: "pre-line" }}>{m.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Pricing ──────────────────────────────────────────────────────────────────

function LandingPricing() {
  return (
    <section id="pricing" style={{ background: "#0A0A08", padding: "96px 0" }}>
      <div className="mx-auto px-6" style={{ maxWidth: 1240 }}>
        <div style={{ marginBottom: 56, textAlign: "center" }}>
          <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: ".14em", textTransform: "uppercase", color: "#A3CC38" }}>
            Тарифи
          </span>
          <h2
            className="lp-hf"
            style={{ marginTop: 12, fontWeight: 700, fontSize: "clamp(32px, 4.5vw, 56px)", lineHeight: 1.06, letterSpacing: "-.025em", color: "#F2F2ED" }}
          >
            Починайте безкоштовно
          </h2>
          <p style={{ margin: "16px auto 0", maxWidth: 440, fontSize: 17, fontWeight: 300, lineHeight: 1.8, color: "#858580" }}>
            Без кредитної картки. Upgrade коли будете готові.
          </p>
        </div>

        <div className="lp-plans-grid grid gap-3" style={{ gridTemplateColumns: "repeat(4, 1fr)" }}>
          {PLAN_CATALOG.map((plan) => {
            const isPopular = !!plan.popular;
            const isFree = plan.priceUsd === 0;
            const cta = isFree ? "Почати безкоштовно" : `Спробувати ${plan.name} →`;
            const href = isFree ? "/register" : `/register?plan=${plan.id}`;
            const priceLabel = isFree ? "0" : `$${plan.priceUsd}`;
            const period = isFree ? "назавжди" : `/міс · ~${plan.priceUah}₴`;
            return (
              <div key={plan.id} className={`lp-plan-card ${isPopular ? "lp-plan-card-popular" : ""}`}>
                {isPopular && <span className="lp-popular-tag">Найпопулярніший</span>}
                <div className="lp-plan-name">{plan.name}</div>
                <div className="lp-plan-price">
                  <span className="lp-plan-price-num">{priceLabel}</span>
                  <span className="lp-plan-price-period">{period}</span>
                </div>
                <p className="lp-plan-desc">{plan.tagline}</p>
                <ul className="lp-plan-features">
                  {plan.highlights.map((f) => (
                    <li key={f} className="lp-plan-feature">
                      <svg viewBox="0 0 16 16" fill="none" width="14" height="14" style={{ flexShrink: 0 }}>
                        <circle cx="8" cy="8" r="7" stroke="#A3CC38" strokeWidth="1.2" />
                        <path d="M5 8.2 7 10.2l4-4.4" stroke="#A3CC38" strokeWidth="1.4" strokeLinecap="round" />
                      </svg>
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href={href}
                  className={`lp-plan-cta ${isPopular ? "lp-plan-cta-lime" : "lp-plan-cta-outline"}`}
                >
                  {cta}
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ─── Testimonials ─────────────────────────────────────────────────────────────

const TESTIMONIALS = [
  {
    text: "Нарешті інструмент, який пояснює не тільки що не так, але й чому це важливо. Ми виправили 40 карток і побачили зростання вже через тиждень.",
    name: "Олена Карпенко",
    role: "Власниця, ModernHome.ua",
    initials: "ОК",
  },
  {
    text: "Підключив для кількох клієнтів — тепер це обов'язковий перший крок у кожному SEO-проєкті. PDF закриває питання «що ти перевіряв» раз і назавжди.",
    name: "Артем Сидоренко",
    role: "SEO-консультант",
    initials: "АС",
  },
  {
    text: "Через Telegram — просто кайф. Скидаєш посилання, отримуєш відповідь за 5 секунд. Нічого важливого більше не проходить мимо.",
    name: "Микола Іваненко",
    role: "Head of E-com, RetailGroup",
    initials: "МІ",
  },
];

function LandingTestimonials() {
  return (
    <section style={{ background: "#0F0F0D", padding: "96px 0" }}>
      <div className="mx-auto px-6" style={{ maxWidth: 1240 }}>
        <div style={{ marginBottom: 56, textAlign: "center" }}>
          <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: ".14em", textTransform: "uppercase", color: "#A3CC38" }}>
            Відгуки
          </span>
          <h2
            className="lp-hf"
            style={{ marginTop: 12, fontWeight: 700, fontSize: "clamp(32px, 4.5vw, 56px)", lineHeight: 1.06, letterSpacing: "-.025em", color: "#F2F2ED" }}
          >
            Що кажуть клієнти
          </h2>
        </div>

        <div className="lp-testi-grid grid gap-3" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
          {TESTIMONIALS.map((t) => (
            <div
              key={t.name}
              className="lp-tcard rounded-lg"
              style={{ border: "1px solid rgba(255,255,255,.07)", background: "#161614", padding: 32 }}
            >
              <div className="lp-hf" style={{ fontSize: 48, fontWeight: 800, color: "rgba(255,255,255,.06)", lineHeight: 0.8, marginBottom: 16 }}>"</div>
              <p style={{ fontSize: 15, lineHeight: 1.65, color: "#858580", marginBottom: 24 }}>«{t.text}»</p>
              <div style={{ width: 24, height: 2, background: "#CBFF47", marginBottom: 16 }} />
              <div className="flex items-center gap-3">
                <div
                  className="lp-hf flex items-center justify-center flex-shrink-0"
                  style={{ width: 38, height: 38, borderRadius: "50%", border: "1px solid rgba(255,255,255,.13)", background: "#262622", fontSize: 13, fontWeight: 700, color: "#A3CC38" }}
                >
                  {t.initials}
                </div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "#F2F2ED" }}>{t.name}</div>
                  <div style={{ marginTop: 2, fontSize: 12, color: "#464640" }}>{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Final CTA ────────────────────────────────────────────────────────────────

function LandingCta() {
  return (
    <section className="lp-cta-wrap" style={{ background: "#CBFF47", padding: "112px 0" }}>
      <div className="mx-auto px-6" style={{ maxWidth: 1240 }}>
        <div className="flex flex-col items-start justify-between gap-10 md:flex-row md:items-end">
          <h2
            className="lp-hf"
            style={{
              fontWeight: 800,
              fontSize: "clamp(44px, 6vw, 84px)",
              lineHeight: 0.97,
              letterSpacing: "-.04em",
              color: "#0A0A08",
              maxWidth: 640,
            }}
          >
            Перевірте першу картку{" "}
            <em style={{ fontStyle: "italic", opacity: 0.5 }}>прямо зараз.</em>
          </h2>
          <div className="flex flex-col items-start gap-3 md:items-end" style={{ paddingBottom: 8 }}>
            <Link
              href="/register"
              style={{
                display: "inline-flex", alignItems: "center", gap: 8,
                padding: "15px 32px",
                background: "#0A0A08", color: "#F2F2ED",
                fontSize: 15, fontWeight: 600, borderRadius: 4,
                textDecoration: "none",
                border: "1px solid rgba(0,0,0,.2)",
                transition: "background .22s ease",
              }}
            >
              Запустити аудит →
            </Link>
            <span style={{ fontSize: 12, color: "rgba(10,10,8,.45)", letterSpacing: ".04em" }}>
              Без кредитної картки · 5 аудитів безкоштовно
            </span>
          </div>
        </div>
        <div
          className="flex items-center justify-between"
          style={{ marginTop: 40, paddingTop: 40, borderTop: "1px solid rgba(0,0,0,.15)" }}
        >
          <span className="lp-hf" style={{ fontSize: 18, fontWeight: 700, letterSpacing: "-.02em", color: "rgba(10,10,8,.55)" }}>SellFix</span>
          <span style={{ fontSize: 13, color: "rgba(10,10,8,.4)" }}>Аудит товарних карток для e-commerce, що зростає.</span>
          <span style={{ fontSize: 13, color: "rgba(10,10,8,.4)" }}>© 2025</span>
        </div>
      </div>
    </section>
  );
}

// ─── Footer ───────────────────────────────────────────────────────────────────

function LandingFooter() {
  return (
    <footer style={{ background: "#060604", padding: "64px 0 40px" }}>
      <div className="mx-auto px-6" style={{ maxWidth: 1240 }}>
        <div
          className="lp-footer-grid grid gap-12 mb-14 pb-12"
          style={{
            gridTemplateColumns: "2fr 1fr 1fr 1fr",
            borderBottom: "1px solid rgba(255,255,255,.07)",
          }}
        >
          {/* Brand */}
          <div className="lp-footer-brand">
            <div className="flex items-center gap-2 mb-3 lp-hf" style={{ fontSize: 18, fontWeight: 700, letterSpacing: "-.02em", color: "#F2F2ED" }}>
              <span className="lp-badge-dot" />
              SellFix
            </div>
            <p style={{ maxWidth: 200, fontSize: 13, lineHeight: 1.6, color: "#464640" }}>
              Автоматичний аудит e-commerce для команд, що ростуть швидше за ринок.
            </p>
          </div>

          {/* Послуги */}
          <div>
            <div style={{ marginBottom: 16, fontSize: 11, fontWeight: 600, letterSpacing: ".14em", textTransform: "uppercase", color: "#252520" }}>
              Послуги
            </div>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 9 }}>
              {([["Аудит картки", "#services"], ["Моніторинг", "#services"], ["PDF-звіти", "#services"], ["Тарифи", "#pricing"]] as [string, string][]).map(([l, href]) => (
                <li key={l}><Link href={href} className="lp-ftr-link" style={{ fontSize: 14, color: "#464640", textDecoration: "none" }}>{l}</Link></li>
              ))}
            </ul>
          </div>

          {/* Компанія */}
          <div>
            <div style={{ marginBottom: 16, fontSize: 11, fontWeight: 600, letterSpacing: ".14em", textTransform: "uppercase", color: "#252520" }}>
              Компанія
            </div>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 9 }}>
              {([["Про нас", "#"], ["Кейси", "#cases"], ["Блог", "#"], ["API", "#"]] as [string, string][]).map(([l, href]) => (
                <li key={l}><Link href={href} className="lp-ftr-link" style={{ fontSize: 14, color: "#464640", textDecoration: "none" }}>{l}</Link></li>
              ))}
            </ul>
          </div>

          {/* Підтримка */}
          <div>
            <div style={{ marginBottom: 16, fontSize: 11, fontWeight: 600, letterSpacing: ".14em", textTransform: "uppercase", color: "#252520" }}>
              Підтримка
            </div>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 9 }}>
              {([["FAQ", "#faq"], ["@SellFixBot", "#"], ["Документація", "#"]] as [string, string][]).map(([l, href]) => (
                <li key={l}><Link href={href} className="lp-ftr-link" style={{ fontSize: 14, color: "#464640", textDecoration: "none" }}>{l}</Link></li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-3 text-center md:flex-row md:text-left">
          <span style={{ fontSize: 12, color: "#252520" }}>© 2025 SellFix. Всі права захищені.</span>
          <div className="flex gap-6">
            {["Конфіденційність", "Умови використання"].map((l) => (
              <Link key={l} href="#" className="lp-ftr-link" style={{ fontSize: 12, color: "#252520", textDecoration: "none" }}>{l}</Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
