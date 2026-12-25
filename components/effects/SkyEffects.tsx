"use client";

import { useEffect, useRef } from "react";

/**
 * 全站氛围特效：方块雪、流星、指针光晕、点击碎片、卡片追光。
 * 整个页面只有一张 canvas 和一个 rAF 循环，替代原来 150 多个常驻动画节点。
 * - 平时约 30 帧绘制；有流星、碎片或指针移动时升到满帧
 * - 连续掉帧会自动减少雪量，仍掉帧则停掉常驻雪花
 * - 切到后台、关闭特效、系统要求减少动态时完全停止
 */

type Flake = { x: number; y: number; vy: number; sway: number; phase: number; size: number; alpha: number; push: number };
type Meteor = { x: number; y: number; speed: number; length: number; hue: number; life: number; ttl: number };
type Shard = { x: number; y: number; vx: number; vy: number; size: number; life: number; pink: boolean };

const AMBIENT_FRAME = 1000 / 31;
const WIND_RADIUS = 120;

const rand = (min: number, max: number) => min + Math.random() * (max - min);

export function SkyEffects() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const glow = glowRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !glow || !ctx) return;

    const root = document.documentElement;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const canHover = matchMedia("(hover: hover) and (pointer: fine)").matches;

    let width = 0;
    let height = 0;
    let frame = 0;
    let lastTick = 0;
    let lastDraw = 0;
    let nextMeteor = 0;
    let night = root.dataset.theme === "night";
    let quality = 1;
    let slow = 0;
    let sampled = 0;
    const flakes: Flake[] = [];
    let meteors: Meteor[] = [];
    let shards: Shard[] = [];
    const pointer = { x: -999, y: -999, gx: 0, gy: 0, movedAt: -9999, seen: false };
    let spot: HTMLElement | null = null;
    let spotDirty = false;

    const makeFlake = (anywhere: boolean): Flake => {
      const depth = Math.random();
      return {
        x: rand(0, width),
        y: anywhere ? rand(0, height) : -10,
        vy: 16 + depth * 34,
        sway: rand(6, 20),
        phase: rand(0, Math.PI * 2),
        size: Math.round(2 + depth * 4),
        alpha: 0.3 + depth * 0.5,
        push: 0
      };
    };

    const fitFlakes = () => {
      const target = Math.round(Math.min(64, Math.max(20, (width * height) / 24000)) * quality);
      while (flakes.length < target) flakes.push(makeFlake(true));
      flakes.length = target;
    };

    const resize = () => {
      width = canvas.width = root.clientWidth;
      height = canvas.height = root.clientHeight;
      fitFlakes();
    };

    const step = (dt: number, now: number) => {
      for (const f of flakes) {
        f.phase += dt * 0.8;
        f.y += f.vy * dt;
        // 指针像一阵风，把附近的雪推开
        const dx = f.x - pointer.x;
        const dy = f.y - pointer.y;
        if (Math.abs(dx) < WIND_RADIUS && Math.abs(dy) < WIND_RADIUS && now - pointer.movedAt < 400) {
          f.push += (dx < 0 ? -1 : 1) * (1 - Math.abs(dx) / WIND_RADIUS) * 260 * dt;
        }
        f.push *= 1 - Math.min(1, dt * 1.6);
        f.x += (Math.sin(f.phase) * f.sway + f.push) * dt;
        if (f.y > height + 10 || f.x < -30 || f.x > width + 30) Object.assign(f, makeFlake(false));
      }

      if (quality > 0 && now > nextMeteor) {
        if (nextMeteor) {
          meteors.push({
            x: rand(-0.1, 0.7) * width,
            y: rand(-0.1, 0.25) * height,
            speed: rand(620, 980),
            length: rand(90, 200),
            hue: rand(200, 340),
            life: 0,
            ttl: rand(0.7, 1.1)
          });
        }
        nextMeteor = now + rand(3200, 7600);
      }
      for (const m of meteors) {
        m.life += dt;
        m.x += m.speed * dt * 0.707;
        m.y += m.speed * dt * 0.707;
      }
      if (meteors.length) meteors = meteors.filter((m) => m.life < m.ttl);

      for (const s of shards) {
        s.life -= dt * 1.7;
        s.vy += 520 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
      }
      if (shards.length) shards = shards.filter((s) => s.life > 0);
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      // 每片雪是一个小方块：底边与右边略深，像被光照到的方块
      ctx.fillStyle = night ? "#7f9be0" : "#8fb0e6";
      for (const f of flakes) {
        ctx.globalAlpha = f.alpha * 0.7;
        ctx.fillRect(f.x + 1, f.y + 1, f.size, f.size);
      }
      ctx.fillStyle = "#ffffff";
      for (const f of flakes) {
        ctx.globalAlpha = f.alpha;
        ctx.fillRect(f.x, f.y, f.size, f.size);
      }

      for (const m of meteors) {
        const fade = Math.sin((m.life / m.ttl) * Math.PI);
        const tail = m.length * 0.707;
        const gradient = ctx.createLinearGradient(m.x - tail, m.y - tail, m.x, m.y);
        gradient.addColorStop(0, `hsl(${m.hue} 90% 70% / 0)`);
        gradient.addColorStop(0.75, `hsl(${m.hue} 90% ${night ? 78 : 66}% / 0.9)`);
        gradient.addColorStop(1, "#ffffff");
        ctx.globalAlpha = fade * (night ? 0.95 : 0.7);
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(m.x - tail, m.y - tail);
        ctx.lineTo(m.x, m.y);
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(m.x - 2, m.y - 2, 5, 5);
      }

      for (const s of shards) {
        ctx.globalAlpha = Math.max(0, s.life);
        ctx.fillStyle = s.pink ? "#f58fc0" : night ? "#a3c0ff" : "#5b86ea";
        ctx.fillRect(s.x, s.y, s.size, s.size);
      }
      ctx.globalAlpha = 1;
    };

    // 帧率守护：真实帧间隔持续偏长时逐级降低雪量
    const guard = (delta: number) => {
      if (delta > 200) return;
      sampled += 1;
      if (delta > 26) slow += 1;
      if (sampled < 120) return;
      if (slow > 48 && quality > 0) {
        quality = quality > 0.5 ? 0.5 : 0;
        fitFlakes();
      }
      sampled = slow = 0;
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (lastTick) guard(now - lastTick);
      lastTick = now;

      if (canHover && pointer.seen) {
        const dx = pointer.x - pointer.gx;
        const dy = pointer.y - pointer.gy;
        if (Math.abs(dx) + Math.abs(dy) > 0.5) {
          pointer.gx += dx * 0.2;
          pointer.gy += dy * 0.2;
          glow.style.transform = `translate3d(${pointer.gx}px, ${pointer.gy}px, 0)`;
        }
      }
      if (spot && spotDirty) {
        const box = spot.getBoundingClientRect();
        spot.style.setProperty("--mx", `${pointer.x - box.left}px`);
        spot.style.setProperty("--my", `${pointer.y - box.top}px`);
        spotDirty = false;
      }

      const lively = meteors.length > 0 || shards.length > 0;
      if (!lively && now - lastDraw < AMBIENT_FRAME - 2) return;
      const dt = Math.min(0.05, (now - lastDraw) / 1000);
      lastDraw = now;
      step(dt, now);
      draw();
    };

    const stop = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      lastTick = 0;
    };

    const sync = () => {
      night = root.dataset.theme === "night";
      const run = root.dataset.fx !== "off" && !calm.matches && !document.hidden;
      if (run && !frame) frame = requestAnimationFrame(tick);
      if (!run) stop();
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.movedAt = performance.now();
      if (!pointer.seen) {
        pointer.seen = true;
        pointer.gx = pointer.x;
        pointer.gy = pointer.y;
        glow.classList.add("is-on");
      }
      spot = event.target instanceof Element ? event.target.closest<HTMLElement>(".panel-hover") : null;
      spotDirty = true;
    };

    const onDown = (event: PointerEvent) => {
      if (!frame) return;
      for (let i = 0; i < 10; i += 1) {
        const angle = (i / 10) * Math.PI * 2 + rand(-0.3, 0.3);
        const speed = rand(90, 220);
        shards.push({
          x: event.clientX,
          y: event.clientY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 90,
          size: rand(3, 7),
          life: 1,
          pink: i % 3 === 0
        });
      }
    };

    resize();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme", "data-fx"] });
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("visibilitychange", sync);
    calm.addEventListener("change", sync);
    // 等首屏内容稳定后再启动，不与加载抢主线程
    const boot = window.setTimeout(sync, 600);

    return () => {
      window.clearTimeout(boot);
      stop();
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.removeEventListener("visibilitychange", sync);
      calm.removeEventListener("change", sync);
    };
  }, []);

  return (
    <>
      <div ref={glowRef} aria-hidden="true" className="fx-glow" />
      <canvas ref={canvasRef} aria-hidden="true" className="fx-canvas" />
    </>
  );
}
