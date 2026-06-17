"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

const NAV_LINKS = [
  ["#services", "Можливості"],
  ["#how", "Як це працює"],
  ["#cases", "Кейси"],
  ["#pricing", "Тарифи"],
  ["#faq", "FAQ"],
] as [string, string][];

export function LandingNav() {
  const [open, setOpen] = useState(false);

  // Lock body scroll when drawer is open
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open]);

  return (
    <>
      <nav
        className="sticky top-0 z-50"
        style={{
          background: "rgba(10,10,8,.92)",
          backdropFilter: "blur(18px)",
          WebkitBackdropFilter: "blur(18px)",
          borderBottom: "1px solid rgba(255,255,255,.07)",
        }}
        aria-label="Головна навігація"
      >
        <div
          className="mx-auto flex items-center justify-between px-6"
          style={{ maxWidth: 1240, height: 68 }}
        >
          {/* Logo */}
          <Link href="/" className="lp-hf flex items-center gap-2" style={{ fontSize: 18, fontWeight: 700, letterSpacing: "-.02em", color: "#F2F2ED", textDecoration: "none" }}>
            <span className="lp-badge-dot" />
            SellFix
          </Link>

          {/* Desktop links */}
          <ul className="hidden items-center gap-8 md:flex" role="list" style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {NAV_LINKS.map(([href, label]) => (
              <li key={href}>
                <a href={href} className="lp-nav-link" style={{ fontSize: 14, color: "#858580", textDecoration: "none" }}>
                  {label}
                </a>
              </li>
            ))}
          </ul>

          {/* Desktop CTAs + hamburger */}
          <div className="flex items-center gap-3">
            <Link href="/login" className="lp-nav-login hidden md:inline-flex">Увійти</Link>
            <Link href="/register" className="lp-nav-cta hidden md:inline-flex">Спробувати →</Link>

            {/* Hamburger — mobile only */}
            <button
              className="md:hidden flex h-10 w-10 items-center justify-center rounded-lg"
              style={{ border: "1px solid rgba(255,255,255,.1)", color: "#F2F2ED" }}
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? "Закрити меню" : "Відкрити меню"}
              aria-expanded={open}
            >
              {open ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" strokeLinecap="round">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" strokeLinecap="round">
                  <path d="M3 6h18M3 12h18M3 18h18" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile drawer backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-40 md:hidden"
          style={{ background: "rgba(10,10,8,.7)", backdropFilter: "blur(4px)" }}
          onClick={() => setOpen(false)}
        />
      )}

      {/* Mobile drawer */}
      <div
        className="fixed inset-y-0 right-0 z-50 w-72 md:hidden"
        style={{
          background: "#161614",
          borderLeft: "1px solid rgba(255,255,255,.1)",
          transform: open ? "translateX(0)" : "translateX(100%)",
          transition: "transform 0.28s cubic-bezier(0.16,1,0.3,1)",
          paddingTop: 80,
        }}
      >
        <nav className="flex flex-col gap-1 px-4">
          {NAV_LINKS.map(([href, label]) => (
            <a
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              style={{ display: "block", padding: "12px 16px", fontSize: 16, fontWeight: 500, color: "#858580", textDecoration: "none", borderRadius: 8 }}
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="mt-6 flex flex-col gap-3 px-4">
          <Link href="/login" className="lp-nav-cta" style={{ textAlign: "center" }} onClick={() => setOpen(false)}>
            Увійти
          </Link>
          <Link href="/register" className="lp-btn-primary" style={{ textAlign: "center" }} onClick={() => setOpen(false)}>
            Спробувати →
          </Link>
        </div>
      </div>
    </>
  );
}
