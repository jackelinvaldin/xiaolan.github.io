"use client";

import { toggleTheme } from "@/components/layout/prefs";

/** 方形的太阳 / 月亮：点一下，昼夜交替。 */
export function SkyOrb({ className }: { className?: string }) {
  return (
    <button
      type="button"
      aria-label="点击日月，切换白天和夜晚"
      title="点我换天"
      data-sfx="sky"
      className={`orb ${className ?? ""}`}
      onClick={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        toggleTheme({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
      }}
    />
  );
}
