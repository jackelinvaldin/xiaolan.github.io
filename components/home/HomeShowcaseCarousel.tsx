"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { CaretLeft, CaretRight } from "@/components/ui/icons";
import { useAutoplay } from "@/components/ui/useAutoplay";
import type { ServerGalleryItem } from "@/lib/data/types";
import { cn } from "@/lib/utils";

export function HomeShowcaseCarousel({ items }: { items: ServerGalleryItem[] }) {
  const slides = items.slice(0, 5);
  const count = slides.length;
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const swipeRef = useRef<number | null>(null);

  const go = (index: number) => setActive((index + count) % count);

  useAutoplay(rootRef, () => go(active + 1), 5000, { enabled: count > 1 });

  const current = slides[active];
  if (!current) return null;

  return (
    <div ref={rootRef}>
      <div
        className="relative aspect-[4/3] touch-pan-y overflow-hidden rounded-card bg-tint shadow-lift md:aspect-[21/9]"
        onPointerDown={(event) => {
          swipeRef.current = event.clientX;
        }}
        onPointerUp={(event) => {
          const start = swipeRef.current;
          swipeRef.current = null;
          if (start === null || event.pointerType === "mouse") return;
          const distance = event.clientX - start;
          if (Math.abs(distance) > 40) go(active + (distance < 0 ? 1 : -1));
        }}
      >
        {slides.map((slide, index) => {
          // 只挂载当前与前后各一张，其余不下载
          const near = [active, (active + 1) % count, (active - 1 + count) % count].includes(index);
          return (
            <div key={slide.id} className="fade-slide absolute inset-0" data-active={index === active}>
              {near ? (
                <Image src={slide.imageUrl} alt={slide.title} fill sizes="(max-width: 1280px) 100vw, 1280px" className="object-cover" draggable={false} />
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="mt-5 flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
        <div aria-live="polite" className="min-h-24 max-w-xl">
          <h3 className="text-2xl font-bold">{current.title}</h3>
          <p className="mt-2 text-sm leading-7 text-ink-soft">{current.description}</p>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" aria-label="上一张展示图" className="icon-btn" onClick={() => go(active - 1)}>
            <CaretLeft size={20} />
          </button>
          {slides.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`切换到${slide.title}`}
              aria-current={index === active}
              onClick={() => go(index)}
              className={cn(
                "relative h-11 w-14 overflow-hidden rounded-box border-2 transition-[opacity,border-color] duration-200 sm:w-16",
                index === active ? "border-primary" : "border-transparent opacity-60 hover:opacity-100"
              )}
            >
              <Image src={slide.imageUrl} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
          <button type="button" aria-label="下一张展示图" className="icon-btn" onClick={() => go(active + 1)}>
            <CaretRight size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}
