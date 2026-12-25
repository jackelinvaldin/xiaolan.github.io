import { Compass, MapPin, ShieldCheck, Strategy } from "@phosphor-icons/react/dist/ssr";

const archive = [
  { icon: Compass, label: "地图类型", value: "未来遗构 / 探索" },
  { icon: ShieldCheck, label: "探索难度", value: "中等，建议组队" },
  { icon: Strategy, label: "推荐玩法", value: "解谜、截图、路线收集" },
  { icon: MapPin, label: "坐标档案", value: "星环平台入口已记录" }
];

export function MapArchivePanel() {
  return (
    <div className="panel p-6">
      <p className="text-lg font-bold">地图档案</p>
      <dl className="mt-5 grid gap-5">
        {archive.map(({ icon: Icon, label, value }) => (
          <div key={label} className="grid grid-cols-[2.75rem_1fr] items-center gap-x-4">
            <span className="row-span-2 grid size-11 place-items-center rounded-box bg-tint text-primary">
              <Icon size={20} />
            </span>
            <dt className="text-sm text-ink-soft">{label}</dt>
            <dd className="font-bold">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
