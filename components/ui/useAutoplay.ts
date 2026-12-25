"use client";

import { type RefObject, useEffect, useRef } from "react";

type AutoplayOptions = {
  enabled?: boolean;
  /** 悬停或聚焦时暂停。由用户主动点了播放的场景应关闭。 */
  pauseOnHover?: boolean;
};

/** 自动轮播计时：元素不在视口、页面在后台时都不推进。 */
export function useAutoplay(
  ref: RefObject<HTMLElement | null>,
  onTick: () => void,
  delay: number,
  { enabled = true, pauseOnHover = true }: AutoplayOptions = {}
) {
  const tick = useRef(onTick);
  useEffect(() => {
    tick.current = onTick;
  });

  useEffect(() => {
    const element = ref.current;
    if (!element || !enabled) return;
    // 自动开始的轮播尊重“减少动态”；用户主动播放的不拦
    if (pauseOnHover && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let visible = false;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    }, { threshold: 0.35 });
    observer.observe(element);

    const timer = window.setInterval(() => {
      if (!visible || document.hidden) return;
      if (pauseOnHover && element.matches(":hover, :focus-within")) return;
      tick.current();
    }, delay);

    return () => {
      window.clearInterval(timer);
      observer.disconnect();
    };
  }, [ref, delay, enabled, pauseOnHover]);
}
