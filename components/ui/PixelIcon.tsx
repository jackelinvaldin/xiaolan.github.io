/**
 * 像素小标志：和方块雪、方形日月同一套语言。
 * 每个图案是一张小位图（X 实色，o 浅色），渲染时按行合并成一条 SVG 路径，不增加节点。
 */
const GLYPHS = {
  heart: [".XX...XX.", "XooX.XXXX", "XoXXXXXXX", "XXXXXXXXX", ".XXXXXXX.", "..XXXXX..", "...XXX...", "....X...."],
  star: ["....X....", "....X....", "...XXX...", "XXXXoXXXX", ".XXoooXX.", "..XXoXX..", "..XXXXX..", ".XXX.XXX.", ".X.....X."],
  flower: ["..XX.XX..", ".XXXXXXX.", ".XXXoXXX.", "..XoooX..", ".XXXoXXX.", ".XXXXXXX.", "..XX.XX..", "....o....", "..ooo....", "....o...."],
  sprout: [".XX...XX.", "XXXX.XXXX", "XXoXXXoXX", ".XXoXoXX.", "...XXX...", "....X....", "....X....", "..ooooo..", ".ooooooo."],
  moon: ["...XXXX..", "..XXX....", ".XXX...o.", ".XXX.....", ".XXX.....", ".XXXX..X.", "..XXXXXX.", "...XXXX.."],
  cloud: ["....XXX....", "...XXXXX...", ".XXXXXXXXX.", "XXXXXXXXXXX", "XXXXXXXXXXX", ".ooooooooo."],
  note: ["...XXXXXX", "...XXXXXX", "...X....X", "...X....X", "...X....X", ".XXX..XXX", "XXXX.XXXX", ".XX...XX."],
  book: ["XXXX.XXXX", "XooXXXooX", "XXXXXXXXX", "XooXXXooX", "XXXXXXXXX", "XooXXXooX", "XXXXXXXXX", "....X...."],
  bell: ["....X....", "..XXXXX..", ".XXXXXXX.", ".XoXXXXX.", ".XoXXXXX.", ".XXXXXXX.", "XXXXXXXXX", "...ooo..."],
  chat: ["XXXXXXXXXX", "XXXXXXXXXX", "XXoXXoXXoX", "XXXXXXXXXX", "XXXXXXXXXX", "..XXX.....", "..X......."],
  gift: ["..XX.XX..", "...XXX...", "XXXXoXXXX", "XXXXoXXXX", ".........", ".XXXoXXX.", ".XXXoXXX.", ".XXXoXXX."],
  picture: ["XXXXXXXXX", "XoooooooX", "XoXoooooX", "XoooooXoX", "XooXoXXXX", "XoXXXXXXX", "XXXXXXXXX"],
  pin: ["..XXXXX..", ".XXXXXXX.", ".XXoooXX.", ".XXoooXX.", ".XXXXXXX.", "..XXXXX..", "...XXX...", "....X...."],
  flag: ["XX.......", "XXXXXXX..", "XXXXXXXXX", "XXoXXXXXX", "XXXXXXX..", "XX.......", "XX.......", "XX......."]
};

export type PixelGlyph = keyof typeof GLYPHS;

function trace(rows: string[], mark: string) {
  let path = "";
  rows.forEach((row, y) => {
    for (const run of row.matchAll(new RegExp(`${mark}+`, "g"))) path += `M${run.index} ${y}h${run[0].length}v1h-${run[0].length}z`;
  });
  return path;
}

export function PixelIcon({ name, className }: { name: PixelGlyph; className?: string }) {
  const rows = GLYPHS[name];
  const size = Math.max(rows.length, rows[0].length);
  const light = trace(rows, "o");

  return (
    <svg
      aria-hidden="true"
      className={`pixel-icon ${className ?? ""}`}
      viewBox={`${(rows[0].length - size) / 2} ${(rows.length - size) / 2} ${size} ${size}`}
      shapeRendering="crispEdges"
      fill="currentColor"
    >
      <path d={trace(rows, "X")} />
      {light ? <path d={light} opacity=".4" /> : null}
    </svg>
  );
}
