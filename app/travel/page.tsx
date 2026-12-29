import type { Metadata } from "next";
import Image from "next/image";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { PageHeading } from "@/components/ui/PageHeading";

export const metadata: Metadata = {
  title: "旅行沙盘",
  description: "在 3D 沙盘上查看青甘小环线和济州岛的每日路线与沿途景点。",
  robots: { index: false, follow: false }
};

const trips = [
  {
    id: "qinggan",
    title: "青甘小环线",
    highlights: "西宁 · 青海湖 · 茶卡盐湖 · 祁连",
    width: 1100,
    height: 550
  },
  {
    id: "jeju",
    title: "济州岛冬日环岛",
    highlights: "济州市 · 城山日出峰 · 西归浦 · 涯月",
    width: 1012,
    height: 506
  }
];

export default function TravelPage() {
  return (
    <main className="px-4 pb-16 pt-24 md:pb-24 md:pt-32">
      <div className="mx-auto max-w-6xl">
        <PageHeading label="TRAVEL" title="旅行沙盘" icon="pin" />
        <div className="mt-7 grid gap-6 md:mt-10 md:grid-cols-2 md:gap-8">
          {trips.map((trip) => (
            <a
              key={trip.id}
              href={`/travel/${trip.id}`}
              aria-label={`打开${trip.title} 3D 沙盘`}
              className="panel panel-hover group overflow-hidden"
            >
              <Image
                src={`/travel/${trip.id}.webp`}
                alt=""
                width={trip.width}
                height={trip.height}
                unoptimized
                className="w-full"
              />
              <div className="flex items-center justify-between gap-3 p-5 lg:p-7">
                <div>
                  <h2 className="text-2xl font-bold lg:text-3xl">{trip.title}</h2>
                  <p className="mt-2 text-sm text-ink-soft lg:text-base">{trip.highlights}</p>
                </div>
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-tint text-primary transition-colors group-hover:bg-primary group-hover:text-on-primary">
                  <ArrowRight size={22} weight="bold" aria-hidden="true" />
                </span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </main>
  );
}
