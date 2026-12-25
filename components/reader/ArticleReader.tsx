"use client";

import { Clock, Highlighter, SpeakerHigh, Stop } from "@/components/ui/icons";
import { useRef, useState, useSyncExternalStore } from "react";
import { play } from "@/components/effects/sound";
import { collectBlocks, readBlocks, speechStore, stopSpeech } from "@/components/reader/speech";
import { cn } from "@/lib/utils";

/** 公告正文：朗读时跟着点亮句子；点一句可以画上荧光笔。标注只留在当前页面。 */
export function ArticleReader({ summary, content }: { summary: string; content: string }) {
  const body = useRef<HTMLDivElement>(null);
  const [marked, setMarked] = useState<ReadonlySet<number>>(new Set());
  const speech = useSyncExternalStore(speechStore.subscribe, speechStore.get, speechStore.server);
  const reading = speech === "reading";
  const sentences = content.match(/[^。！？!?\n]+[。！？!?]*\n*|\n+/g) ?? [content];
  const minutes = Math.max(1, Math.round((summary.length + content.length) / 350));

  function toggle(index: number) {
    // 正在拖选文字时不打扰
    if (!window.getSelection()?.isCollapsed) return;
    const next = new Set(marked);
    const added = !next.delete(index);
    if (added) next.add(index);
    play(added ? "star" : "off");
    setMarked(next);
  }

  return (
    <div ref={body}>
      <p className="mt-6 text-lg leading-9 text-ink-soft">{summary}</p>
      <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-soft">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => (reading ? stopSpeech() : readBlocks(collectBlocks(body.current)))}
        >
          {reading ? <Stop size={17} weight="fill" /> : <SpeakerHigh size={17} weight="fill" />}
          {reading ? "停止朗读" : "朗读公告"}
        </button>
        <span className="inline-flex items-center gap-1.5">
          <Clock size={17} /> 约 {minutes} 分钟
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Highlighter size={17} /> 点句子可以标记
        </span>
      </div>
      {speech === "failed" ? (
        <p role="status" className="mt-3 text-sm text-bad">
          当前设备没有可用的中文语音，暂时不能朗读。
        </p>
      ) : null}
      <div className="reader mt-6 whitespace-pre-line rounded-card border border-line bg-card p-6 text-base leading-9 text-ink">
        {sentences.map((sentence, index) =>
          sentence.trim() ? (
            <span
              key={index}
              data-sentence=""
              role="button"
              tabIndex={0}
              aria-pressed={marked.has(index)}
              data-sfx="none"
              className={cn("sentence", marked.has(index) && "is-marked")}
              onClick={() => toggle(index)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" && event.key !== " ") return;
                event.preventDefault();
                toggle(index);
              }}
            >
              {sentence}
            </span>
          ) : (
            sentence
          )
        )}
      </div>
    </div>
  );
}
