"use client";

import { Check, CopySimple, Pause, Play } from "@/components/ui/icons";
import { useEffect, useRef, useState } from "react";
import { note } from "@/components/effects/sound";
import { PixelIcon, type PixelGlyph } from "@/components/ui/PixelIcon";
import { cn } from "@/lib/utils";

const marks: PixelGlyph[] = ["cloud", "sprout", "moon", "heart", "star", "flower", "note", "star"];
const LINE_MS = 1900;

/** 服务器寄语：点一句点亮一句，也可以按顺序逐句播放。滚动浮现的效果保持原样。 */
export function VerseReader({ lines }: { lines: string[] }) {
  const [active, setActive] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [copied, setCopied] = useState<"done" | "failed" | null>(null);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!playing || active === null) return;
    [0, 2, 4].forEach((step, i) => note(active + step, i * 0.09));
    const row = list.current?.children[active];
    const box = row?.getBoundingClientRect();
    if (box && (box.top < 120 || box.bottom > innerHeight - 90)) row?.scrollIntoView({ block: "center" });
    const timer = window.setTimeout(() => {
      if (active + 1 < lines.length) setActive(active + 1);
      else setPlaying(false);
    }, LINE_MS);
    return () => window.clearTimeout(timer);
  }, [active, playing, lines.length]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(null), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(active === null ? lines.join("\n") : lines[active]);
      setCopied("done");
    } catch {
      setCopied("failed");
    }
  }

  return (
    <div>
      <div
        ref={list}
        data-lit={active === null ? undefined : ""}
        className="verse-list grid gap-4 text-xl font-medium leading-relaxed md:gap-6 md:text-3xl"
      >
        {lines.map((line, index) => (
          <p key={line} className="verse">
            <button
              type="button"
              data-sfx="none"
              aria-pressed={active === index}
              aria-label={line}
              className="verse-line"
              onClick={() => {
                setPlaying(false);
                setActive(active === index ? null : index);
                note(index);
                note(index + 2, 0.08);
              }}
            >
              <PixelIcon name={marks[index % marks.length]} />
              {active === index
                ? Array.from(line).map((char, i) => (
                    <span key={i} aria-hidden="true" className="verse-char" style={{ "--i": i } as React.CSSProperties}>
                      {char}
                    </span>
                  ))
                : line}
            </button>
          </p>
        ))}
      </div>
      <div className="mt-8 flex flex-wrap gap-2">
        <button
          type="button"
          data-sfx="none"
          className="btn btn-ghost btn-sm"
          onClick={() => {
            if (!playing) setActive(active === null || active === lines.length - 1 ? 0 : active);
            setPlaying(!playing);
          }}
        >
          {playing ? <Pause size={17} weight="fill" /> : <Play size={17} weight="fill" />}
          {playing ? "暂停" : "逐句播放"}
        </button>
        <button type="button" data-sfx="star" className={cn("btn btn-ghost btn-sm", copied === "done" && "!text-ok")} onClick={() => void copy()}>
          {copied === "done" ? <Check size={17} weight="bold" /> : <CopySimple size={17} />}
          <span aria-live="polite">
            {copied === "done" ? "已复制" : copied === "failed" ? "复制失败" : active === null ? "复制全文" : "复制这句"}
          </span>
        </button>
      </div>
    </div>
  );
}
