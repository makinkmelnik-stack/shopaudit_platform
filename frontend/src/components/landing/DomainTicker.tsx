"use client";

import { useEffect, useState } from "react";

const DOMAINS = ["solomono.com", "stylus.ua", "rozetka.com.ua", "kupi.ua"];

/** Typewriter effect cycling through sample domains (matches the mockup). */
export function DomainTicker() {
  const [text, setText] = useState("");

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setText(DOMAINS[0]);
      return;
    }

    let di = 0;
    let ci = 0;
    let deleting = false;
    let timer: ReturnType<typeof setTimeout>;

    const tick = () => {
      const word = DOMAINS[di];
      setText(word.slice(0, ci));
      if (!deleting) {
        if (ci < word.length) {
          ci++;
          timer = setTimeout(tick, 90);
        } else {
          deleting = true;
          timer = setTimeout(tick, 1500);
        }
      } else {
        if (ci > 0) {
          ci--;
          timer = setTimeout(tick, 45);
        } else {
          deleting = false;
          di = (di + 1) % DOMAINS.length;
          timer = setTimeout(tick, 350);
        }
      }
    };
    tick();
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="mt-7 flex h-9 items-center justify-center text-xl font-bold tracking-tight text-brand-600 sm:text-2xl">
      <span>{text}</span>
      <span className="ml-0.5 inline-block h-[0.95em] w-0.5 animate-blink rounded bg-slate-400" />
    </div>
  );
}
