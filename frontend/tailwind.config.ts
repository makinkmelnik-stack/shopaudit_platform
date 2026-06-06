import type { Config } from "tailwindcss";

// Design tokens mirror the landing mockup (blue #2563eb, soft surfaces, Manrope).
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#2563eb",
          50: "#eff4ff",
          100: "#dbe6fe",
          500: "#3b82f6",
          600: "#2563eb",
          700: "#1d4ed8",
        },
        ink: "#0f172a",
        muted: "#64748b",
        line: "#e8edf4",
        surface: "#f4f7fb",
      },
      fontFamily: {
        sans: ["Manrope", "system-ui", "-apple-system", "sans-serif"],
      },
      borderRadius: {
        xl2: "20px",
      },
      boxShadow: {
        card: "0 14px 40px -18px rgba(15,23,42,.16)",
        cardlg: "0 30px 70px -28px rgba(37,99,235,.20)",
        soft: "0 1px 2px rgba(15,23,42,.05)",
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "none" },
        },
        blink: { "0%,50%": { opacity: "1" }, "50.01%,100%": { opacity: "0" } },
      },
      animation: {
        fadeUp: "fadeUp .6s cubic-bezier(.2,.7,.3,1) forwards",
        blink: "blink 1s steps(2,start) infinite",
      },
    },
  },
  plugins: [],
};

export default config;
