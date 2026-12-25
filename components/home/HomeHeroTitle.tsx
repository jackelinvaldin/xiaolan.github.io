"use client";

import { useEffect, useState } from "react";

const titles = ["琢光绮梦，诗丽画境", "你好琢梦，你好小蓝"];

/** 标题逐字翻转。只有这一小块会重渲染；切到后台时停下。 */
export function HomeHeroTitle() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setActive((value) => (value + 1) % titles.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, []);

  const lines = titles[active].split("，");

  return (
    <h1 aria-label={titles[0]} className="text-[clamp(3rem,8vw,6.5rem)] font-bold leading-[1.12] tracking-tight">
      {lines.map((line, row) => (
        <span key={`${active}-${row}`} aria-hidden="true" className="block">
          {Array.from(row === 0 ? `${line}，` : line).map((char, index) => (
            <span key={index} className="hero-char" style={{ "--i": row * 5 + index } as React.CSSProperties}>
              {char}
            </span>
          ))}
        </span>
      ))}
    </h1>
  );
}
