"use client";

import { useEffect } from "react";
import { note, play, type Sfx } from "@/components/effects/sound";

/**
 * 全站的按键反馈只挂一组委托监听，现有按钮和链接不用逐个改。
 * 需要特别音色的元素写 data-sfx；.hop 里的字可以逐个点响。
 */
const STUDY_KEYS: Record<string, Sfx> = { "1": "unknown", "2": "fuzzy", "3": "known", ArrowLeft: "tap", ArrowRight: "tap", " ": "flip" };

function hop(el: Element, height: number, delay = 0) {
  const root = document.documentElement;
  if (root.dataset.fx === "off" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  el.animate(
    [
      { transform: "none" },
      { transform: `translateY(${-height}px) rotate(${Math.random() * 12 - 6}deg)`, offset: 0.35 },
      { transform: "translateY(0) scale(1.12, 0.84)", offset: 0.72 },
      { transform: "none" }
    ],
    { duration: 460, delay, easing: "cubic-bezier(0.3, 0, 0.3, 1)" }
  );
}

/**
 * 转场快照盖住整屏时，浏览器会把点击算到 <html> 上，等于点了没反应。
 * 这时立刻收尾，再把点击交给它本来要点的控件，连续快速点击也不会丢。
 */
function finishWipe(event: MouseEvent) {
  const running = document
    .getAnimations()
    .filter((item) => item.effect instanceof KeyframeEffect && item.effect.pseudoElement?.startsWith("::view-transition"));
  if (!running.length) return;
  running.forEach((item) => item.finish());
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

  let tries = 0;
  const retry = () => {
    const el = document.elementFromPoint(event.clientX, event.clientY);
    if (!el || el === document.documentElement) {
      if ((tries += 1) < 20) requestAnimationFrame(retry);
      return;
    }
    const control = el.closest<HTMLElement>("a, button, [role=button], input, select, textarea");
    control?.focus({ preventScroll: true });
    control?.click();
  };
  requestAnimationFrame(retry);
}

function soundFor(el: HTMLElement): Sfx {
  if (el.dataset.sfx) return el.dataset.sfx as Sfx;
  const label = el.getAttribute("aria-label") ?? "";
  if (/返回|关闭|上一/.test(label)) return "back";
  // 事件在捕获阶段读到的是切换前的状态
  const state = el.getAttribute("aria-pressed") ?? el.getAttribute("aria-expanded");
  if (state) return state === "true" ? "off" : "on";
  return el.tagName === "A" ? "nav" : "tap";
}

export function Feedback() {
  useEffect(() => {
    const root = document.documentElement;

    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      if (target === root) return finishWipe(event);

      const control = target.closest<HTMLElement>("[data-sfx], button, a, summary, select, [role=button]");
      if (control) {
        if (control.dataset.sfx !== "none") play(soundFor(control));
        return;
      }

      const char = target.closest(".hop > *, .hero-char");
      if (!char?.parentElement) return;
      const row = [...char.parentElement.children];
      const index = row.indexOf(char);
      if (char.classList.contains("hop-icon")) {
        // 点小标志：整行字依次跳一遍
        row.forEach((el, i) => {
          hop(el, 12, i * 45);
          if (i < 10) note(i, i * 0.06);
        });
        return;
      }
      note(index);
      hop(char, 18);
      if (row[index - 1]) hop(row[index - 1], 7, 50);
      if (row[index + 1]) hop(row[index + 1], 7, 50);
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target?.matches("input, textarea")) return play("key");
      const sfx = STUDY_KEYS[event.key];
      if (!sfx || target?.closest("dialog, select") || !document.querySelector("#study [aria-label='点击翻卡']")) return;
      // 焦点在按钮上按空格会触发按钮自己的点击音
      if (event.key === " " && target?.closest("button, a")) return;
      play(sfx);
    };

    document.addEventListener("click", onClick, true);
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("keydown", onKey, true);
    };
  }, []);

  return null;
}
