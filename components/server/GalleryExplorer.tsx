"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { CaretLeft, CaretRight, X } from "@/components/ui/icons";
import type { ServerGalleryItem } from "@/lib/data/types";
import { cn } from "@/lib/utils";

type Filter = "all" | ServerGalleryItem["category"];

export function GalleryExplorer({
  items,
  categories
}: {
  items: ServerGalleryItem[];
  categories: { value: ServerGalleryItem["category"]; label: string }[];
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<number | null>(null);

  const visible = useMemo(
    () => (filter === "all" ? items : items.filter((item) => item.category === filter)),
    [filter, items]
  );
  const chips: { value: Filter; label: string }[] = [{ value: "all", label: "全部" }, ...categories];

  return (
    <>
      <div role="group" aria-label="按分类筛选" className="mt-8 flex flex-wrap gap-2">
        {chips.map((chip) => (
          <button
            key={chip.value}
            type="button"
            aria-pressed={filter === chip.value}
            onClick={() => setFilter(chip.value)}
            className="chip px-4 py-2 text-sm font-medium transition-[background-color,transform] active:scale-95"
          >
            {chip.label}
          </button>
        ))}
      </div>

      <div key={filter} className="page-enter mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((item, index) => {
          const lead = filter === "all" && index === 0;
          return (
            <button
              key={item.id}
              type="button"
              aria-label={`放大查看${item.title}`}
              onClick={() => setOpen(index)}
              className={cn("panel panel-hover group flex flex-col overflow-hidden text-left", lead && "sm:col-span-2 lg:row-span-2")}
            >
              <span className={cn("relative block w-full overflow-hidden bg-tint", lead ? "aspect-[4/3] lg:aspect-auto lg:flex-1" : "aspect-[16/10]")}>
                <Image
                  src={item.imageUrl}
                  alt={item.title}
                  fill
                  priority={lead}
                  sizes={lead ? "(max-width: 1024px) 100vw, 840px" : "(max-width: 640px) 100vw, 420px"}
                  className="object-cover transition-transform duration-500 ease-soft group-hover:scale-[1.04]"
                />
              </span>
              <span className="block p-5">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-lg font-bold">{item.title}</span>
                  <span className="shrink-0 text-xs text-ink-faint">{item.categoryName}</span>
                </span>
                <span className="mt-2 block text-sm leading-7 text-ink-soft">{item.description}</span>
              </span>
            </button>
          );
        })}
      </div>

      {open !== null && visible[open] ? (
        <Lightbox items={visible} index={open} onMove={setOpen} onClose={() => setOpen(null)} />
      ) : null}
    </>
  );
}

function Lightbox({
  items,
  index,
  onMove,
  onClose
}: {
  items: ServerGalleryItem[];
  index: number;
  onMove: (index: number) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const swipe = useRef<number | null>(null);
  const item = items[index];

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const move = (step: 1 | -1) => onMove((index + step + items.length) % items.length);

  return (
    <dialog
      ref={ref}
      aria-label={item.title}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") move(-1);
        if (event.key === "ArrowRight") move(1);
      }}
      className="panel w-[min(72rem,calc(100vw-2rem))] max-w-none overflow-hidden p-0"
    >
      <div
        className="relative aspect-[4/3] touch-pan-y bg-[#0f1b43] sm:aspect-video"
        onPointerDown={(event) => {
          swipe.current = event.clientX;
        }}
        onPointerUp={(event) => {
          const start = swipe.current;
          swipe.current = null;
          if (start === null || event.pointerType === "mouse") return;
          const distance = event.clientX - start;
          if (Math.abs(distance) > 40) move(distance < 0 ? 1 : -1);
        }}
      >
        <Image key={item.id} src={item.imageUrl} alt={item.title} fill sizes="(max-width: 1200px) 100vw, 1152px" className="rise object-contain" draggable={false} />
      </div>
      <div className="flex items-center gap-1 p-4 pl-6">
        <div className="mr-auto min-w-0">
          <p className="text-lg font-bold">{item.title}</p>
          <p className="mt-1 line-clamp-2 text-sm leading-6 text-ink-soft">{item.description}</p>
        </div>
        <button type="button" aria-label="上一张" className="icon-btn" onClick={() => move(-1)}>
          <CaretLeft size={20} />
        </button>
        <button type="button" aria-label="下一张" className="icon-btn" onClick={() => move(1)}>
          <CaretRight size={20} />
        </button>
        <button type="button" aria-label="关闭" className="icon-btn" onClick={() => ref.current?.close()}>
          <X size={20} />
        </button>
      </div>
    </dialog>
  );
}
