import type { HTMLAttributes, PropsWithChildren } from "react";
import { cn } from "@/lib/utils";

type GlassPanelProps = PropsWithChildren<HTMLAttributes<HTMLDivElement>>;

/** 实色面板。名字沿用旧组件，但不再使用 backdrop-filter。 */
export function GlassPanel({ children, className, ...props }: GlassPanelProps) {
  return (
    <div className={cn("panel", className)} {...props}>
      {children}
    </div>
  );
}
