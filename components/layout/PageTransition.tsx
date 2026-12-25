"use client";

import { usePathname } from "next/navigation";
import { type PropsWithChildren, useState } from "react";

/** 首次打开不做入场动画（避免拖慢首屏绘制），站内跳转时才淡入。 */
export function PageTransition({ children }: PropsWithChildren) {
  const pathname = usePathname();
  const [entry] = useState(pathname);

  return (
    <div key={pathname} className={pathname === entry ? undefined : "page-enter"}>
      {children}
    </div>
  );
}
