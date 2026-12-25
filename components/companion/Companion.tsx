"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { stopSpeech } from "@/components/reader/speech";

const loadPanel = () => import("@/components/companion/CompanionPanel");
const CompanionPanel = dynamic(loadPanel, { ssr: false });

/** 右下角的小方块：会看向指针、会眨眼，点开是阅读和声音的小工具。 */
export function Companion() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  // 换页时停止朗读
  useEffect(() => stopSpeech, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={box} className="fixed bottom-4 right-4 z-40">
      {open ? <CompanionPanel /> : null}
      <button
        id="buddy"
        type="button"
        aria-label="阅读和声音设置"
        title="阅读和声音设置"
        aria-expanded={open}
        className="buddy"
        onPointerEnter={() => void loadPanel()}
        onClick={() => setOpen(!open)}
      >
        <svg aria-hidden="true" viewBox="0 0 16 18" shapeRendering="crispEdges">
          {/* 头顶的小芽 */}
          <path d="M7 1h1v4H7zM4 1h3v1H4zM8 0h4v1H8zM8 1h3v1H8z" fill="#3f9d78" />
          <path d="M2 4h12v1h1v12h-1v1H2v-1H1V5h1z" fill="#3f6fe0" />
          <path d="M2 4h12v1H2zM1 5h1v11H1z" fill="#8fb4ff" />
          <path d="M3 7h10v8H3z" fill="#eaf2ff" />
          <path d="M3 12h2v1H3zM11 12h2v1h-2z" fill="#f58fc0" />
          <g className="buddy-eyes" fill="#14284f">
            <path d="M5 9h1v2H5zM10 9h1v2h-1z" />
          </g>
          <path d="M7 13h2v1H7z" fill="#14284f" />
        </svg>
      </button>
    </div>
  );
}
