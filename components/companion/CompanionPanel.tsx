"use client";

import { ArrowUp, SpeakerHigh, SpeakerSlash, Stop } from "@/components/ui/icons";
import { useState, useSyncExternalStore } from "react";
import { setSound, soundOn } from "@/components/effects/sound";
import { type ReadSize, setReadSize } from "@/components/layout/prefs";
import { collectBlocks, readBlocks, speechStore, stopSpeech } from "@/components/reader/speech";

const sizes: [ReadSize, string][] = [
  ["m", "标准"],
  ["l", "大"],
  ["xl", "特大"]
];

const row = "flex min-h-11 w-full items-center gap-3 rounded-box px-3 text-sm font-medium transition-colors hover:bg-tint";

export default function CompanionPanel() {
  const [sound, setSoundState] = useState(soundOn);
  const [size, setSize] = useState(() => (document.documentElement.dataset.read ?? "m") as ReadSize);
  const speech = useSyncExternalStore(speechStore.subscribe, speechStore.get, speechStore.server);
  const reading = speech === "reading";

  return (
    <div role="group" aria-label="阅读和声音设置" className="panel buddy-panel absolute bottom-full right-0 mb-3 w-64 p-2">
      <button
        type="button"
        role="switch"
        aria-checked={sound}
        data-sfx="none"
        className={row}
        onClick={() => {
          setSound(!sound);
          setSoundState(!sound);
        }}
      >
        {sound ? <SpeakerHigh size={19} /> : <SpeakerSlash size={19} />}
        按键音效
        <span className="switch ml-auto" />
      </button>

      <div role="group" aria-label="正文字号" className="flex items-center gap-1 px-3 py-2 text-sm font-medium">
        字号
        <span className="ml-auto flex gap-1">
          {sizes.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={size === value}
              data-sfx="tap"
              className="chip min-h-9 px-3 text-sm"
              onClick={() => {
                setReadSize(value);
                setSize(value);
              }}
            >
              {label}
            </button>
          ))}
        </span>
      </div>

      <button
        type="button"
        className={row}
        onClick={() => (reading ? stopSpeech() : readBlocks(collectBlocks(document.querySelector("main"))))}
      >
        {reading ? <Stop size={19} weight="fill" /> : <SpeakerHigh size={19} />}
        {reading ? "停止朗读" : "朗读本页"}
      </button>
      {speech === "failed" ? (
        <p role="status" className="px-3 pb-2 text-sm text-bad">
          没有可朗读的文字，或设备没有中文语音。
        </p>
      ) : null}

      <button type="button" className={row} onClick={() => window.scrollTo({ top: 0 })}>
        <ArrowUp size={19} />
        返回顶部
      </button>
    </div>
  );
}
