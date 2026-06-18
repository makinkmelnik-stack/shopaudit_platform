import type { Config } from "tailwindcss";

// SellFix design tokens — lime (#CBFF47) brand, dark surfaces.
// Semantic surfaces are CSS-variable backed so the whole app flips with the
// `.dark` class on <html> (see globals.css + ThemeProvider).
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#CBFF47",
          50: "rgb(var(--brand-50) / <alpha-value>)",
          100: "rgb(var(--brand-100) / <alpha-value>)",
          500: "#CBFF47",
          600: "#A3CC38",
          700: "#7DA62A",
        },
        ink: "rgb(var(--ink) / <alpha-value>)",
        muted: "rgb(var(--muted) / <alpha-value>)",
        line: "rgb(var(--line) / <alpha-value>)",
        surface: "rgb(var(--bg) / <alpha-value>)",
        card: "rgb(var(--card) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["Manrope", "system-ui", "-apple-system", "sans-serif"],
      },
      borderRadius: {
        xl2: "20px",
      },
      boxShadow: {
        card: "0 14px 40px -18px rgba(15,23,42,.12)",
        cardlg: "0 30px 70px -28px rgba(163,204,56,.20)",
        soft: "0 1px 2px rgba(15,23,42,.05)",
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "none" },
        },
        blink: { "0%,50%": { opacity: "1" }, "50.01%,100%": { opacity: "0" } },
        resolveFlash: {
          "0%": { backgroundColor: "rgba(16,185,129,0.14)" },
          "100%": { backgroundColor: "transparent" },
        },
        modalIn: {
          "0%": { opacity: "0", transform: "scale(0.95)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        modalOut: {
          "0%": { opacity: "1", transform: "scale(1)" },
          "100%": { opacity: "0", transform: "scale(0.97)" },
        },
        ctaAppear: {
          "0%": { boxShadow: "0 0 0 0 rgba(203,255,71,0.6)" },
          "60%": { boxShadow: "0 0 0 12px rgba(203,255,71,0)" },
          "100%": { boxShadow: "none" },
        },
        ringPulse: {
          "0%, 100%": { opacity: "0.3" },
          "50%": { opacity: "0.85" },
        },
      },
      animation: {
        fadeUp: "fadeUp .6s cubic-bezier(.2,.7,.3,1) both",
        blink: "blink 1s steps(2,start) infinite",
        "resolve-flash": "resolveFlash .5s ease-out forwards",
        "modal-in": "modalIn 0.15s cubic-bezier(0.16,1,0.3,1)",
        "modal-out": "modalOut 0.12s ease-in forwards",
        "cta-appear": "ctaAppear 0.6s ease-out 0.4s both",
        "ring-pulse": "ringPulse 2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
