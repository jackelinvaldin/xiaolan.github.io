"use client";

import { MoonStars, Snowflake, SunHorizon } from "@/components/ui/icons";
import { toggleFx, toggleTheme } from "@/components/layout/prefs";

/** 图标由 CSS 根据 <html data-*> 切换，不需要 React 状态，也不会产生水合差异。 */
export function PrefButtons() {
  return (
    <>
      <button
        type="button"
        aria-label="切换白天和夜晚"
        title="切换白天和夜晚"
        data-sfx="sky"
        className="icon-btn"
        onClick={(event) => toggleTheme({ x: event.clientX, y: event.clientY })}
      >
        <MoonStars size={19} className="night:hidden" />
        <SunHorizon size={19} className="hidden night:block" />
      </button>
      <button
        type="button"
        aria-label="开启或关闭动态特效"
        title="开启或关闭动态特效"
        className="icon-btn [[data-fx=off]_&]:opacity-45"
        onClick={toggleFx}
      >
        <Snowflake size={19} />
      </button>
    </>
  );
}
