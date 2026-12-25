import { PixelIcon, type PixelGlyph } from "@/components/ui/PixelIcon";

/**
 * 可以逐字点响的标题。文字照常显示，指针扫过时像琴键一样抬起。
 * 点击由全站的 Feedback 统一处理，这里只输出标记，不增加客户端脚本。
 * 外层标题需要自己写 aria-label，读屏听到的是完整的一句。
 */
export function HopText({ text, icon }: { text: string; icon?: PixelGlyph }) {
  // 英文单词保持整体，不在词中间换行
  const parts = text.match(/[A-Za-z0-9]+|\s+|[^\sA-Za-z0-9]/g) ?? [];

  return (
    <span aria-hidden="true" className="hop">
      {parts.map((part, index) => (/^\s+$/.test(part) ? " " : <span key={index}>{part}</span>))}
      {icon ? (
        <span className="hop-icon">
          <PixelIcon name={icon} />
        </span>
      ) : null}
    </span>
  );
}
