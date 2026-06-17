"use client";

import { useState } from "react";

const ITEMS = [
  {
    q: "Як почати? Потрібна реєстрація?",
    a: "Ні. Введіть URL магазину прямо на головній сторінці — отримаєте результат за 5 секунд без реєстрації. Для збереження звітів, PDF та моніторингу потрібен безкоштовний акаунт.",
  },
  {
    q: "Які платформи підтримуються?",
    a: "Будь-який публічний URL: Rozetka, Prom.ua, Shopify, WooCommerce, OpenCart та власні сайти. Єдина умова — сторінка публічно доступна.",
  },
  {
    q: "Що входить у PDF-звіт?",
    a: "Загальна оцінка, аналіз 40+ параметрів, помилки з поясненням впливу на конверсію, пріоритизовані рекомендації. Готовий передати команді або клієнту без пояснень.",
  },
  {
    q: "Як влаштований моніторинг?",
    a: "Додаєте URL до списку — система перевіряє із заданою частотою. При критичних змінах (ціна, наявність, мета-теги, title) отримуєте миттєве сповіщення в Telegram.",
  },
  {
    q: "Чи є безкоштовний тариф?",
    a: "Так. Базовий аудит назавжди безкоштовний — 5 запитів на день. PDF-звіти, моніторинг та розширені перевірки входять у платні плани від $12/місяць.",
  },
  {
    q: "Чи є Telegram-бот?",
    a: "Так. @SellFixBot дозволяє запустити аудит прямо в Telegram — відправте посилання і отримайте звіт за 5 секунд без відкриття браузера.",
  },
];

const DIV_BORDER = "1px solid rgba(255,255,255,.07)";

export function LandingFaq() {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <div className="lp-faq-grid grid gap-16" style={{ gridTemplateColumns: "1fr 1fr" }}>
      {/* Left sticky */}
      <div className="lp-faq-sticky" style={{ position: "sticky", top: 96, alignSelf: "start" }}>
        <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: ".14em", textTransform: "uppercase", color: "#A3CC38" }}>
          FAQ
        </span>
        <h2
          className="lp-hf"
          style={{ marginTop: 12, fontWeight: 700, fontSize: "clamp(32px, 4vw, 52px)", lineHeight: 1.06, letterSpacing: "-.025em", color: "#F2F2ED" }}
        >
          Питання та<br />відповіді
        </h2>
        <p style={{ marginTop: 16, fontSize: 17, fontWeight: 300, lineHeight: 1.8, color: "#858580" }}>
          Тут найчастіші запити перед стартом. Якщо не знайшли — пишіть напряму.
        </p>
        <div style={{ marginTop: 40, borderTop: DIV_BORDER, paddingTop: 32 }}>
          <p style={{ marginBottom: 16, fontSize: 14, color: "#464640" }}>Залишилось питання?</p>
          <a href="mailto:hello@sellfix.com" className="lp-btn-secondary">
            Написати нам →
          </a>
        </div>
      </div>

      {/* Right accordion */}
      <div>
        {ITEMS.map((item, i) => {
          const isOpen = open === i;
          return (
            <div
              key={i}
              style={{
                borderBottom: DIV_BORDER,
                ...(i === 0 ? { borderTop: DIV_BORDER } : {}),
              }}
            >
              <button
                style={{ display: "flex", width: "100%", alignItems: "center", justifyContent: "space-between", gap: 16, padding: "20px 0", background: "none", border: "none", cursor: "pointer", textAlign: "left" }}
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : i)}
              >
                <span
                  className="lp-hf"
                  style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.35, letterSpacing: "-.01em", color: "#F2F2ED" }}
                >
                  {item.q}
                </span>
                <span
                  className="lp-faq-ic"
                  aria-hidden="true"
                  style={isOpen ? { background: "#CBFF47", borderColor: "#CBFF47", color: "#0A0A08" } : undefined}
                >
                  <svg
                    width="10" height="10" viewBox="0 0 10 10" fill="none"
                    style={{ transform: isOpen ? "rotate(45deg)" : "none", transition: "transform .28s cubic-bezier(.4,0,.2,1)" }}
                  >
                    <path d="M5 2v6M2 5h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </span>
              </button>

              {/* grid-rows accordion — no max-height hack */}
              <div
                className="motion-safe:transition-[grid-template-rows] motion-safe:duration-300 grid"
                style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}
              >
                <div className="overflow-hidden">
                  <p style={{ paddingBottom: 20, fontSize: 15, lineHeight: 1.72, color: "#858580" }}>{item.a}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
