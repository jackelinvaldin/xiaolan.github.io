import Image from "next/image";
import { Compass, MapPin, Path, ShieldCheck } from "@phosphor-icons/react/dist/ssr";
import { ActionButton } from "@/components/ActionButton";
import { MotionSection } from "@/components/MotionSection";
import { PageHeading } from "@/components/ui/PageHeading";

const mapBlocks = [
  { icon: Compass, title: "星环之境", text: "未来遗构区域，适合探索、截图和路线收集。" },
  { icon: ShieldCheck, title: "主城花园", text: "社区共建区域，适合轻量建筑和活动布置。" },
  { icon: Path, title: "雪境原野", text: "偏自然风景路线，适合巡礼和地标打卡。" },
  { icon: MapPin, title: "坐标档案", text: "MVP 先展示档案卡，后续接入收藏和详情页。" }
];

export const metadata = {
  title: "地图档案"
};

export default function ServerMapsPage() {
  return (
    <main className="px-4 pb-24 pt-32">
      <section className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
        <div>
          <PageHeading label="MAPS" title="地图档案与区域介绍" icon="pin">
            将服务器地图按故事、探索难度、坐标和推荐玩法整理，方便玩家进入不同区域。
          </PageHeading>
          <ActionButton href="/server" className="mt-8">
            返回服务器专区
          </ActionButton>
        </div>
        <div className="relative min-h-[320px] overflow-hidden rounded-card shadow-lift md:min-h-[480px]">
          <Image
            src="/images/server/server-home-reading.jpg"
            alt="星环之境地图档案"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 720px"
            className="object-cover"
          />
        </div>
      </section>
      <MotionSection className="mx-auto mt-20 grid max-w-7xl gap-x-16 gap-y-12 md:grid-cols-2">
        {mapBlocks.map((block) => {
          const Icon = block.icon;
          return (
            <div key={block.title} className="grid grid-cols-[3.5rem_1fr] gap-5">
              <span className="grid size-14 place-items-center rounded-box bg-primary text-on-primary">
                <Icon size={26} />
              </span>
              <div>
                <h2 className="text-2xl font-bold">{block.title}</h2>
                <p className="mt-2 leading-7 text-ink-soft">{block.text}</p>
              </div>
            </div>
          );
        })}
      </MotionSection>
    </main>
  );
}
