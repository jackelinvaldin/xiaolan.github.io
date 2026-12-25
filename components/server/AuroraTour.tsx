"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { Pause, Play } from "@/components/ui/icons";
import { useAutoplay } from "@/components/ui/useAutoplay";

/** 极光巡礼：点播放后，几处夜景坐标依次淡入。 */
export function AuroraTour({ images }: { images: { src: string; alt: string }[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [active, setActive] = useState(0);

  useAutoplay(ref, () => setActive((value) => (value + 1) % images.length), 2600, {
    enabled: playing,
    pauseOnHover: false
  });

  return (
    <div className="panel p-3">
      <div ref={ref} className="relative aspect-video overflow-hidden rounded-box bg-[#0f1b43]">
        {images.map((image, index) => (
          <div key={image.src} className="fade-slide absolute inset-0" data-active={index === active}>
            {index === 0 || playing || index === active ? (
              <Image src={image.src} alt={image.alt} fill sizes="(max-width: 1024px) 100vw, 480px" className="object-cover" />
            ) : null}
          </div>
        ))}
        <button
          type="button"
          aria-label={playing ? "暂停地图预告片" : "播放地图预告片"}
          onClick={() => setPlaying((value) => !value)}
          className={
            playing
              ? "absolute bottom-3 right-3 grid size-11 place-items-center rounded-full bg-card text-ink transition-transform active:scale-95"
              : "absolute left-1/2 top-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-primary text-on-primary transition-transform hover:scale-105 active:scale-95"
          }
        >
          {playing ? <Pause size={18} weight="fill" /> : <Play size={24} weight="fill" />}
        </button>
      </div>
      <p className="px-2 pb-1 pt-4 text-sm leading-7 text-ink-soft">
        极光巡礼会串联服务器中的夜景、湖面和雪境坐标，适合截图与散步。
      </p>
    </div>
  );
}
