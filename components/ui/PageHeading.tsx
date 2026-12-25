import { ViewTransition } from "react";
import { HopText } from "@/components/ui/HopText";
import type { PixelGlyph } from "@/components/ui/PixelIcon";

/** 子页面统一的页头。morph 相同的标题会在两个页面之间飞过去。 */
export function PageHeading({
  label,
  title,
  icon,
  morph,
  children
}: {
  label: React.ReactNode;
  title: string;
  icon?: PixelGlyph;
  morph?: string;
  children?: React.ReactNode;
}) {
  const heading = (
    <h1 aria-label={title} className="mt-3 w-fit text-4xl font-bold leading-[1.15] tracking-tight md:text-6xl">
      <HopText text={title} icon={icon} />
    </h1>
  );

  return (
    <>
      <p className="text-sm font-medium tracking-[0.16em] text-ink-faint">{label}</p>
      {morph ? (
        <ViewTransition name={morph} default="none" share="morph">
          {heading}
        </ViewTransition>
      ) : (
        heading
      )}
      {children ? <p className="mt-5 max-w-2xl text-lg leading-8 text-ink-soft">{children}</p> : null}
    </>
  );
}
