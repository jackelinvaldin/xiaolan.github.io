"use client";

import { SpeakerHigh } from "@/components/ui/icons";
import { speakWord } from "@/components/reader/speech";
import { cn } from "@/lib/utils";

/** 念一遍英文单词。可以放在能点击的卡片里，不会触发翻面。 */
export function SpeakButton({ word, className }: { word: string; className?: string }) {
  return (
    <button
      type="button"
      data-sfx="none"
      aria-label={`朗读 ${word}`}
      title="听发音"
      onClick={(event) => {
        event.stopPropagation();
        speakWord(word);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") event.stopPropagation();
      }}
      className={cn("grid size-10 place-items-center rounded-full bg-card text-primary transition active:scale-90", className)}
    >
      <SpeakerHigh size={19} weight="fill" />
    </button>
  );
}
