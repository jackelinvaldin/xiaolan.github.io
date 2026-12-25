import { Gauge, GameController, Heartbeat, Sparkle, UsersThree } from "@phosphor-icons/react/dist/ssr";
import { serverStatus } from "@/lib/data/site";

const tiles = [
  { icon: UsersThree, label: "玩家", value: serverStatus.players },
  { icon: Gauge, label: "延迟", value: serverStatus.latency },
  { icon: GameController, label: "版本", value: serverStatus.version },
  { icon: Sparkle, label: "活动", value: serverStatus.event }
];

export function ServerStatusPanel() {
  return (
    <div className="panel p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-lg font-bold">服务器状态</p>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-ok-tint px-3 py-1 text-sm font-bold text-ok">
          <Heartbeat size={16} weight="bold" />
          {serverStatus.state}
        </span>
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-3">
        {tiles.map(({ icon: Icon, label, value }) => (
          <div key={label} className="rounded-box bg-tint p-4">
            <dt className="flex items-center gap-1.5 text-sm text-ink-soft">
              <Icon size={16} />
              {label}
            </dt>
            <dd className="mt-1.5 text-xl font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
