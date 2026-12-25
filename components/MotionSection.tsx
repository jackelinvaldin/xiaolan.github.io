import type { PropsWithChildren } from "react";
import { cn } from "@/lib/utils";

/** 滚动进入视口时浮现，由 CSS view() 时间线驱动，不占主线程。 */
export function MotionSection({ children, className }: PropsWithChildren<{ className?: string }>) {
  return <section className={cn("reveal", className)}>{children}</section>;
}
