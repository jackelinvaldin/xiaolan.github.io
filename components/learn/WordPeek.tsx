"use client";

import { useState } from "react";
import { SpeakButton } from "@/components/reader/SpeakButton";
import type { WordEntry } from "@/lib/data/words";

/** 学习页的单词小样：点一下看释义，再点换下一个。只拿到几个词，不会下载整份词库，也不记录进度。 */
export function WordPeek({ words }: { words: WordEntry[] }) {
  const [step, setStep] = useState(0);
  const entry = words[Math.floor(step / 2) % words.length];
  const revealed = step % 2 === 1;

  return (
    <div className="relative">
      <button
        type="button"
        data-sfx="flip"
        onClick={() => setStep((value) => value + 1)}
        className="grid min-h-72 w-full grid-rows-[1fr_auto] rounded-box bg-tint p-6 text-center transition-transform duration-200 active:scale-[0.99]"
      >
        <span key={step} className="pop grid content-center gap-4" aria-live="polite">
          <span className="text-5xl font-bold tracking-tight md:text-6xl">{entry.word}</span>
          {revealed ? <span className="whitespace-pre-line leading-7 text-ink-soft">{entry.meaning}</span> : null}
        </span>
        <span className="text-sm text-ink-soft">{revealed ? "点击换下一个" : "点击看释义"}</span>
      </button>
      <SpeakButton word={entry.word} className="absolute right-4 top-4" />
    </div>
  );
}
