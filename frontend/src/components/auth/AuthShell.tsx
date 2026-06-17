import Link from "next/link";
import "../../app/landing.css";

/** Shared visual wrapper for the login & register pages. */
export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="lp flex min-h-screen flex-col items-center justify-center bg-[#0A0A08] px-5 py-12">
      {/* Logo */}
      <Link
        href="/"
        className="lp-hf mb-8 flex items-center gap-2 no-underline text-xl font-extrabold tracking-tight text-[#F2F2ED]"
        aria-label="SellFix — на головну"
      >
        <span className="lp-badge-dot" />
        SellFix
      </Link>

      {/* Card */}
      <div className="w-full max-w-md rounded-xl border border-white/10 bg-[#161614] px-8 py-9">
        <h1 className="lp-hf mb-1 text-2xl font-extrabold tracking-tight text-[#F2F2ED]">
          {title}
        </h1>
        <p className="mb-6 text-sm leading-relaxed text-[#858580]">
          {subtitle}
        </p>
        {children}
      </div>

      <p className="mt-6 text-xs text-[#464640]">
        © {new Date().getFullYear()} SellFix
      </p>
    </div>
  );
}
