"use client";

import { usePathname } from "next/navigation";
import { type PropsWithChildren, useRef, useState, ViewTransition } from "react";

/** 整屏转场的总时长，要和 globals.css 里的 page-in 保持一致。 */
export const WIPE_MS = 760;

/** 上一次转场明显掉帧的设备，之后改用原来的淡入，不再做整屏快照。 */
function heavyOk() {
  if (typeof document === "undefined") return true;
  const { lite, fx } = document.documentElement.dataset;
  return lite === undefined && fx !== "off";
}

/**
 * 首次打开不做入场动画（避免拖慢首屏绘制），站内跳转时才淡入。
 * 随网址更换的 ViewTransition 只是一个触发点，配合 <html> 上的 view-transition-name 对整屏做新旧快照，
 * 转场画面由 globals.css 里的 ::view-transition-*(root) 决定。
 */
export function PageTransition({ children }: PropsWithChildren) {
  const pathname = usePathname();
  const [entry] = useState(pathname);
  const wipe = heavyOk();
  const shell = useRef<HTMLDivElement>(null);

  // 只有整屏转场真的开始时才会调用；浏览器前进后退不走快照，那时保留原来的淡入
  const onWipe = () => {
    // 淡入让位，避免两套动画叠着重绘
    shell.current?.getAnimations().forEach((item) => item.finish());
    // 画布特效让路：新页面的快照是实时的，画布每动一下整屏都要重新合成
    window.dispatchEvent(new Event("zq-hold"));
  };

  return (
    <>
      <ViewTransition key={pathname} default="none" enter={wipe ? "page-cue" : "none"} onEnter={onWipe}>
        <span aria-hidden="true" className="page-cue" />
      </ViewTransition>
      <div key={`page:${pathname}`} className={pathname === entry ? undefined : "page-enter"} ref={shell}>
        {children}
      </div>
    </>
  );
}
