import Image from "next/image";
import { Compass, Crown, MapTrifold } from "@phosphor-icons/react/dist/ssr";
import { ActionButton } from "@/components/ActionButton";
import { AuroraTour } from "@/components/server/AuroraTour";
import { MapArchivePanel } from "@/components/server/MapArchivePanel";
import { ServerCarousel } from "@/components/server/ServerCarousel";
import { ServerDock } from "@/components/server/ServerDock";
import { ServerStatusPanel } from "@/components/server/ServerStatusPanel";
import { serverGallery, serverScenes } from "@/lib/data/server-gallery";
import { cn } from "@/lib/utils";

const highlights = [
  { label: "地图故事", icon: MapTrifold },
  { label: "遗迹探索", icon: Compass },
  { label: "建筑设定", icon: Crown }
];

const tourImages = [
  { src: "/images/server/purple-aurora-night.jpg", alt: "紫色极光下的夜景" },
  { src: "/images/server/future-ring-rain.jpg", alt: "极光与月影铺在湖面上" },
  { src: "/images/server/snow-wilderness.jpg", alt: "飘雪的雪境原野" }
];

// 每个场景的按钮去向：第一屏顺着往下看，后两屏进入相册与地图
const sceneLinks: Record<string, { primary: string; secondary: string }> = {
  home: { primary: "#aurora", secondary: "/server/maps" },
  aurora: { primary: "#relic", secondary: "/server/gallery" },
  relic: { primary: "/server/maps", secondary: "/server/gallery" }
};

export function ServerExperience() {
  return (
    <main>
      {serverScenes.map((scene, index) => (
        <SceneSection key={scene.id} scene={scene} index={index} />
      ))}
      <ServerDock />
    </main>
  );
}

function SceneSection({ scene, index }: { scene: (typeof serverScenes)[number]; index: number }) {
  const isHome = index === 0;
  const isFinal = index === 2;
  const Title = isHome ? "h1" : "h2";
  const links = sceneLinks[scene.id];

  return (
    <section
      id={scene.id}
      className={cn(
        "relative flex min-h-[100dvh] scroll-mt-0 flex-col justify-center overflow-hidden bg-[#0f1b43] px-4 pb-12 pt-28",
        // 屏幕外的场景整体跳过绘制，雨幕和星野动画也随之暂停
        !isHome && "[contain-intrinsic-size:auto_100vh] [content-visibility:auto]"
      )}
    >
      <Image
        src={scene.imageUrl}
        alt=""
        fill
        priority={isHome}
        sizes="100vw"
        className={cn("scene-media object-cover", isFinal && "object-[70%_50%]")}
      />
      <div className="scene-scrim absolute inset-0" />
      {isFinal ? <div className="rain-layer" /> : <div className="star-field" />}

      <div className="relative mx-auto grid w-full max-w-7xl gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:pr-16">
        <div className="text-[#f3f7ff]">
          {scene.label === scene.title ? null : <p className="text-base font-medium text-[#c0d4ff]">{scene.label}</p>}
          <Title className="mt-3 text-5xl font-bold leading-[1.1] tracking-tight sm:text-6xl lg:text-7xl">{scene.title}</Title>
          <p className="mt-5 max-w-xl text-lg leading-8 text-[#d5dff5]">{scene.subtitle}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ActionButton href={links.primary}>{scene.primaryAction}</ActionButton>
            <ActionButton href={links.secondary} variant="ghost">
              {scene.secondaryAction}
            </ActionButton>
          </div>
          {isHome ? null : (
            <ul className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-[#d5dff5]">
              {highlights.map(({ label, icon: Icon }) => (
                <li key={label} className="flex items-center gap-2">
                  <Icon size={20} />
                  {label}
                </li>
              ))}
            </ul>
          )}
        </div>

        {isHome ? <ServerStatusPanel /> : isFinal ? <MapArchivePanel /> : <AuroraTour images={tourImages} />}
      </div>

      {isHome ? (
        <div className="relative mx-auto mt-10 w-full max-w-7xl lg:pr-16">
          <ServerCarousel items={serverGallery.slice(0, 5)} />
        </div>
      ) : null}
    </section>
  );
}
