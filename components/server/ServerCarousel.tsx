"use client";

import Image from "next/image";
import { CaretLeft, CaretRight } from "@/components/ui/icons";
import { useRef } from "react";
import type { ServerGalleryItem } from "@/lib/data/types";

/** 原生滚动吸附，不监听 scroll，也没有 React 状态。 */
export function ServerCarousel({ items }: { items: ServerGalleryItem[] }) {
  const trackRef = useRef<HTMLDivElement>(null);

  function move(direction: 1 | -1) {
    const track = trackRef.current;
    const card = track?.firstElementChild;
    if (!track || !card) return;
    track.scrollBy({ left: direction * (card.clientWidth + 16), behavior: "smooth" });
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between text-[#d5dff5]">
        <p className="text-sm">横向滑动查看更多服务器画面</p>
        <div className="flex">
          <button type="button" aria-label="上一张" className="icon-btn !text-[#f3f7ff] hover:!text-ink" onClick={() => move(-1)}>
            <CaretLeft size={20} />
          </button>
          <button type="button" aria-label="下一张" className="icon-btn !text-[#f3f7ff] hover:!text-ink" onClick={() => move(1)}>
            <CaretRight size={20} />
          </button>
        </div>
      </div>
      <div
        ref={trackRef}
        tabIndex={0}
        role="group"
        aria-label="服务器画面"
        className="no-scrollbar -mx-4 grid snap-x snap-mandatory scroll-px-4 auto-cols-[80%] grid-flow-col gap-4 overflow-x-auto overscroll-x-contain px-4 sm:auto-cols-[46%] lg:mx-0 lg:scroll-px-0 lg:auto-cols-[calc((100%-2rem)/3)] lg:px-0"
      >
        {items.map((item) => (
          <article key={item.id} className="panel grid snap-start grid-cols-[40%_1fr] overflow-hidden">
            <div className="relative min-h-32 bg-tint">
              <Image src={item.imageUrl} alt={item.title} fill sizes="220px" className="object-cover" />
            </div>
            <div className="p-4">
              <h3 className="font-bold">{item.title}</h3>
              <p className="mt-1.5 line-clamp-3 text-sm leading-6 text-ink-soft">{item.description}</p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
