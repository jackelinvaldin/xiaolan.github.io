"use client";

import Link from "next/link";
import { type ComponentProps, useState } from "react";

/**
 * 有点击意图（悬停、聚焦、触摸）时才预取目标页面。
 * 默认的 Link 一进入视口就预取，导航栏会让每个页面都提前下载全站脚本，包括背单词的整份词库。
 */
export function IntentLink(props: Omit<ComponentProps<typeof Link>, "prefetch" | "onPointerEnter" | "onTouchStart" | "onFocus">) {
  const [intent, setIntent] = useState(false);
  const arm = () => setIntent(true);

  return <Link {...props} prefetch={intent ? null : false} onPointerEnter={arm} onTouchStart={arm} onFocus={arm} />;
}
