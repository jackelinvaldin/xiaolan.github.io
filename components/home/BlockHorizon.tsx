/** 方块地平线：构建时算好的两条阶梯折线，运行时零计算。 */
function ridge(columns: number, base: number, swing: number, seed: number) {
  const step = 1440 / columns;
  let path = "M0 240";
  for (let i = 0; i < columns; i += 1) {
    const wave = Math.sin(i * 0.31 + seed) * 0.6 + Math.sin(i * 0.83 + seed * 2.1) * 0.4;
    const top = Math.round((base - wave * swing) / 12) * 12;
    path += `V${top}H${Math.round((i + 1) * step)}`;
  }
  return `${path}V240Z`;
}

const back = ridge(60, 112, 62, 1.4);
const front = ridge(40, 176, 40, 4.2);

export function BlockHorizon() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[24vh] min-h-36 overflow-hidden">
      <svg className="hill-back absolute inset-0 size-full" viewBox="0 0 1440 240" preserveAspectRatio="none">
        <path d={back} fill="var(--hill-back)" shapeRendering="crispEdges" />
      </svg>
      <svg className="absolute inset-0 size-full" viewBox="0 0 1440 240" preserveAspectRatio="none">
        <path d={front} fill="var(--hill-front)" shapeRendering="crispEdges" />
      </svg>
    </div>
  );
}
