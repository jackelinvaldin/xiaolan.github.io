"use client";

import { useEffect, useRef } from "react";
import { WIPE_MS } from "@/components/layout/PageTransition";

/**
 * 全站氛围特效：方块雪、流星、指针光晕、点击碎片、卡片追光、指针流光丝带、天幕流光。
 * 所有特效共用一个循环，替代原来 150 多个常驻动画节点。
 * - 平时约 30 帧，由定时器唤醒，两帧之间主线程完全空闲；有流星、碎片或指针移动时升到满帧
 * - 天幕流光画在 72x40 的小画布上，由浏览器平滑放大，和雪花同一帧提交，不额外触发合成
 * - 连续掉帧会自动减少雪量，仍掉帧则停掉常驻雪花
 * - 切到后台、关闭特效、系统要求减少动态时完全停止
 */

type Flake = { x: number; y: number; vy: number; sway: number; phase: number; size: number; alpha: number; push: number };
type Meteor = { x: number; y: number; speed: number; length: number; hue: number; life: number; ttl: number };
type Shard = { x: number; y: number; vx: number; vy: number; size: number; life: number; pink: boolean };

const AMBIENT_FRAME = 1000 / 31;
const WIND_RADIUS = 120;
const AURORA_W = 72;
const AURORA_H = 40;
const RIBBON = 16;

type Rgb = [number, number, number];
// 每条流光：颜色、不透明度、纵向位置、流速、波长。
// 不透明度按最亮时刻核算过：夜间小字对比度不低于 4.5，白天与没有流光时基本相同，调亮前先重新核算
const AURORA: Record<"day" | "night", [Rgb, number, number, number, number][]> = {
  day: [
    [[255, 255, 255], 0.62, 0.42, 0.22, 0.07],
    [[255, 196, 224], 0.24, 0.6, -0.17, 0.09],
    [[120, 172, 255], 0.04, 0.34, 0.13, 0.05]
  ],
  night: [
    [[72, 128, 255], 0.18, 0.44, 0.22, 0.07],
    [[240, 120, 190], 0.08, 0.62, -0.17, 0.09],
    [[96, 206, 255], 0.05, 0.34, 0.13, 0.05]
  ]
};

const rand = (min: number, max: number) => min + Math.random() * (max - min);

export function SkyEffects() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const auroraRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const glow = glowRef.current;
    const aurora = auroraRef.current;
    const ctx = canvas?.getContext("2d");
    const sky = aurora?.getContext("2d");
    if (!canvas || !glow || !aurora || !ctx || !sky) return;

    const root = document.documentElement;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const canHover = matchMedia("(hover: hover) and (pointer: fine)").matches;

    let width = 0;
    let height = 0;
    let frame = 0;
    let timer = 0;
    let fast = false;
    let holding = 0;
    let relaxed = false;
    let auroraTurn = 0;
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
    // 流光丝带：一串点依次追赶前一个点，停下后自然收拢
    const ribbon = Array.from({ length: RIBBON }, () => ({ x: 0, y: 0 }));
    let ribbonLength = 0;
    // 右下角小方块的视线和眨眼，只在数值变化时写一次 DOM
    let buddy: HTMLElement | null = null;
    let look = "";
    let nextBlink = 0;
    let strips: HTMLCanvasElement[] = [];

    const paintStrips = () => {
      strips = AURORA[night ? "night" : "day"].map(([[r, g, b], alpha]) => {
        const strip = document.createElement("canvas");
        strip.width = 1;
        strip.height = 32;
        const pen = strip.getContext("2d");
        if (pen) {
          const fill = pen.createLinearGradient(0, 0, 0, 32);
          fill.addColorStop(0, `rgb(${r} ${g} ${b} / 0)`);
          fill.addColorStop(0.62, `rgb(${r} ${g} ${b} / ${alpha})`);
          fill.addColorStop(1, `rgb(${r} ${g} ${b} / 0)`);
          pen.fillStyle = fill;
          pen.fillRect(0, 0, 1, 32);
        }
        return strip;
      });
    };

    const drawAurora = (now: number) => {
      const t = now / 1000;
      sky.clearRect(0, 0, AURORA_W, AURORA_H);
      AURORA[night ? "night" : "day"].forEach(([, , level, speed, wave], i) => {
        for (let x = 0; x < AURORA_W; x += 1) {
          const drift = x * wave + t * speed;
          const y = AURORA_H * (level + 0.16 * Math.sin(drift + i * 2) + 0.07 * Math.sin(drift * 2.3 - t * 0.2));
          const tall = AURORA_H * (0.46 + 0.16 * Math.sin(drift * 1.7 + i));
          sky.globalAlpha = 0.45 + 0.55 * Math.sin(drift * 1.3 + t * 0.11 + i * 1.8) ** 2;
          sky.drawImage(strips[i], x, y - tall * 0.62, 1, tall);
        }
      });
    };

    const pullRibbon = () => {
      let x = pointer.x;
      let y = pointer.y;
      ribbonLength = 0;
      for (const p of ribbon) {
        const dx = x - p.x;
        const dy = y - p.y;
        p.x += dx * 0.5;
        p.y += dy * 0.5;
        ribbonLength += Math.abs(dx) + Math.abs(dy);
        x = p.x;
        y = p.y;
      }
    };

    const watchPointer = (now: number) => {
      buddy ??= document.getElementById("buddy");
      if (!buddy) return;
      if (now > nextBlink) {
        if (nextBlink) {
          buddy.dataset.blink = "";
          window.setTimeout(() => buddy?.removeAttribute("data-blink"), 140);
        }
        nextBlink = now + rand(2600, 6200);
      }
      if (!pointer.seen) return;
      const dx = pointer.x - (width - 44);
      const dy = pointer.y - (height - 44);
      const next = `${Math.abs(dx) < 60 ? 0 : Math.sign(dx)} ${Math.abs(dy) < 60 ? 0 : Math.sign(dy)}`;
      if (next === look) return;
      look = next;
      const [lx, ly] = next.split(" ");
      buddy.style.setProperty("--look-x", lx);
      buddy.style.setProperty("--look-y", ly);
    };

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

      if (ribbonLength > 10) {
        ctx.lineCap = "round";
        for (let i = 1; i < RIBBON; i += 1) {
          const a = ribbon[i - 1];
          const b = ribbon[i];
          const fade = 1 - i / RIBBON;
          ctx.globalAlpha = Math.min(1, ribbonLength / 160) * fade * (night ? 0.7 : 0.55);
          ctx.strokeStyle = `hsl(${218 + (i / RIBBON) * 112} 88% ${night ? 78 : 68}%)`;
          ctx.lineWidth = 1 + fade * 6;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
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
      if (delta > 300) return;
      sampled += 1;
      if (delta > (fast ? 26 : relaxed ? 110 : 64)) slow += 1;
      if (sampled < 120) return;
      if (slow > 48 && quality > 0) {
        quality = quality > 0.5 ? 0.5 : 0;
        fitFlakes();
      }
      sampled = slow = 0;
    };

    const wake = () => {
      timer = 0;
      frame = requestAnimationFrame(tick);
    };

    const tick = (now: number) => {
      if (lastTick) guard(now - lastTick);
      lastTick = now;
      let gliding = false;

      if (canHover && pointer.seen) {
        const dx = pointer.x - pointer.gx;
        const dy = pointer.y - pointer.gy;
        if (Math.abs(dx) + Math.abs(dy) > 0.5) {
          pointer.gx += dx * 0.2;
          pointer.gy += dy * 0.2;
          glow.style.transform = `translate3d(${pointer.gx}px, ${pointer.gy}px, 0)`;
          gliding = true;
        }
        if (quality > 0 && (gliding || ribbonLength > 1)) pullRibbon();
      }
      if (spot && spotDirty) {
        const box = spot.getBoundingClientRect();
        spot.style.setProperty("--mx", `${pointer.x - box.left}px`);
        spot.style.setProperty("--my", `${pointer.y - box.top}px`);
        spotDirty = false;
      }

      const lively = meteors.length > 0 || shards.length > 0 || ribbonLength > 10;
      if (lively || now - lastDraw >= AMBIENT_FRAME - 4) {
        const dt = Math.min(0.05, (now - lastDraw) / 1000);
        lastDraw = now;
        step(dt, now);
        draw();
        auroraTurn += dt;
        if (quality > 0 && auroraTurn > 0.06) {
          auroraTurn = 0;
          // 服务器专区的整屏大图会把天空完全盖住，不必画
          if (location.pathname !== "/server") drawAurora(now);
          watchPointer(now);
        }
      }

      // 没有快速运动时，用定时器跳过中间那一帧，页面真正空闲下来
      fast = lively || gliding;
      if (fast) frame = requestAnimationFrame(tick);
      else {
        frame = 0;
        timer = window.setTimeout(wake, AMBIENT_FRAME * (relaxed ? 2 : 1) - 10);
      }
    };

    // 有指针或点击时立即恢复满帧
    const nudge = () => {
      if (!timer) return;
      window.clearTimeout(timer);
      wake();
    };

    const stop = () => {
      if (frame) cancelAnimationFrame(frame);
      if (timer) window.clearTimeout(timer);
      frame = timer = 0;
      lastTick = 0;
    };

    const sync = () => {
      const dark = root.dataset.theme === "night";
      if (dark !== night || !strips.length) {
        night = dark;
        paintStrips();
      }
      const run = root.dataset.fx !== "off" && !calm.matches && !document.hidden && !holding;
      if (run && !frame && !timer) frame = requestAnimationFrame(tick);
      if (!run) stop();
    };

    // 转场时暂停画布，顺便量一下帧率；明显掉帧的设备以后改用轻量转场
    const onHold = () => {
      window.clearTimeout(holding);
      holding = window.setTimeout(() => {
        holding = 0;
        sync();
      }, WIPE_MS);
      stop();
      const start = performance.now();
      let frames = 0;
      let last = start;
      let worst = 0;
      const count = (now: number) => {
        frames += 1;
        worst = Math.max(worst, now - last);
        last = now;
        if (now - start < WIPE_MS - 120) return void requestAnimationFrame(count);
        const average = (now - start) / frames;
        if (!document.hidden && (average > 24 || worst > 160)) root.dataset.lite = "";
      };
      requestAnimationFrame(count);
    };

    // 窗口看得见但没在用时，常驻特效再放慢一半
    const onFocus = () => {
      relaxed = !document.hasFocus();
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
        for (const p of ribbon) Object.assign(p, { x: pointer.x, y: pointer.y });
        glow.classList.add("is-on");
      }
      spot = event.target instanceof Element ? event.target.closest<HTMLElement>(".panel-hover") : null;
      spotDirty = true;
      nudge();
    };

    const onDown = (event: PointerEvent) => {
      if (!frame && !timer) return;
      nudge();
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
    window.addEventListener("zq-hold", onHold);
    window.addEventListener("focus", onFocus);
    window.addEventListener("blur", onFocus);
    document.addEventListener("visibilitychange", sync);
    calm.addEventListener("change", sync);
    // 等首屏内容稳定后再启动，不与加载抢主线程
    const boot = window.setTimeout(sync, 600);

    return () => {
      window.clearTimeout(boot);
      window.clearTimeout(holding);
      window.removeEventListener("zq-hold", onHold);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("blur", onFocus);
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
      <canvas ref={auroraRef} width={AURORA_W} height={AURORA_H} aria-hidden="true" className="aurora" />
      <div ref={glowRef} aria-hidden="true" className="fx-glow" />
      <canvas ref={canvasRef} aria-hidden="true" className="fx-canvas" />
    </>
  );
}
