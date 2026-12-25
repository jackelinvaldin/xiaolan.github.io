import Image from "next/image";
import Link from "next/link";
import { ArrowRight, UsersThree } from "@phosphor-icons/react/dist/ssr";
import { ActionButton } from "@/components/ActionButton";
import { AnnouncementCard } from "@/components/announcements/AnnouncementCard";
import { BlockHorizon } from "@/components/home/BlockHorizon";
import { HeroFlipFrame } from "@/components/home/HeroFlipFrame";
import { HomeHeroTitle } from "@/components/home/HomeHeroTitle";
import { HomeShowcaseCarousel } from "@/components/home/HomeShowcaseCarousel";
import { SkyOrb } from "@/components/home/SkyOrb";
import { VerseReader } from "@/components/home/VerseReader";
import { MotionSection } from "@/components/MotionSection";
import { HopText } from "@/components/ui/HopText";
import { getAnnouncements, getCommunityPosts } from "@/lib/repository";
import { serverGallery } from "@/lib/data/server-gallery";
import { siteNameEn } from "@/lib/data/site";
import { teamMembers } from "@/lib/data/team";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

const serverMessage = [
  "尽然时光于何流转消散数十年",
  "它仍然一如既往散发着顽强的生命力",
  "无论不为人知的自己在现实中遭遇着何等压迫",
  "他们仍然带着初心与热爱为它奉献着自我",
  "它曾被众生冠为最伟大的作品",
  "它于曦月流转间守望着最伟大的玩家",
  "而显然他们已经不应该被称作玩家",
  "他们是这伟大传说的缔造者"
];

export const revalidate = 300;

export default async function HomePage() {
  const [announcements, communityPosts] = await Promise.all([
    getAnnouncements(),
    getCommunityPosts(20)
  ]);

  const [lead, ...restAnnouncements] = announcements.slice(0, 3);

  return (
    <main>
      <section className="relative overflow-hidden px-4 pb-[calc(24vh+1rem)] pt-24">
        <SkyOrb className="z-10 right-[9%] top-32 md:right-[42%] md:top-32" />
        <BlockHorizon />
        <div className="relative mx-auto grid min-h-[calc(76dvh-7rem)] max-w-7xl items-center gap-12 md:grid-cols-[1.25fr_0.75fr]">
          <div className="pt-10 md:pt-0">
            <p className="text-sm font-medium tracking-[0.16em] text-ink-faint">{siteNameEn}</p>
            <div className="mt-4">
              <HomeHeroTitle />
            </div>
            <p className="mt-5 text-lg text-ink-soft">蓝水警尘梦，夜吟开草堂。</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ActionButton href="/server">进入服务器</ActionButton>
              <ActionButton href="/community" variant="ghost">
                浏览社区
              </ActionButton>
            </div>
          </div>
          <div className="flex justify-center pr-6 md:justify-end">
            <HeroFlipFrame />
          </div>
        </div>
      </section>

      <section className="px-4 py-24 md:py-32">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-10 lg:grid-cols-[0.7fr_1.3fr]">
            <h2 aria-label="服务器寄语" className="h-fit w-fit text-4xl font-bold md:text-5xl lg:sticky lg:top-32">
              <HopText text="服务器寄语" icon="heart" />
            </h2>
            <VerseReader lines={serverMessage} />
          </div>

          <div className="no-scrollbar -mx-4 mt-20 grid snap-x snap-mandatory auto-cols-[78%] grid-flow-col gap-4 overflow-x-auto px-4 py-2 sm:auto-cols-[46%] lg:mx-0 lg:grid-flow-row lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:overflow-visible lg:px-0">
            {teamMembers.map((member) => (
              <article key={member.id} className="panel flex snap-center flex-col overflow-hidden">
                {member.avatarUrl ? (
                  <div className="relative h-32">
                    <Image
                      src={member.avatarUrl}
                      alt={`${member.displayName}头像`}
                      fill
                      sizes="(max-width: 640px) 78vw, 420px"
                      className="object-cover object-[50%_28%]"
                    />
                  </div>
                ) : (
                  <div className="grid h-32 place-items-center text-[#0d1a42]" style={{ background: member.accent }}>
                    <UsersThree size={34} weight="fill" />
                  </div>
                )}
                <div className="p-5">
                  <h3 className="text-xl font-bold">{member.displayName}</h3>
                  <p className="mt-1 text-sm font-medium text-primary">{member.role}</p>
                  <p className="mt-3 text-sm leading-6 text-ink-soft">{member.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <MotionSection className="px-4 py-20">
        <div className="mx-auto max-w-7xl">
          <h2 aria-label="服务器展示" className="w-fit text-4xl font-bold md:text-5xl">
            <HopText text="服务器展示" icon="picture" />
          </h2>
          <p className="mt-4 max-w-xl text-base leading-8 text-ink-soft">
            从玩家日常到雨幕遗构，服务器专区用真实截图串起每个场景。
          </p>
          <div className="mt-8">
            <HomeShowcaseCarousel items={serverGallery} />
          </div>
          <ActionButton href="/server" variant="ghost" className="mt-6">
            打开沉浸页
          </ActionButton>
        </div>
      </MotionSection>

      <MotionSection className="px-4 py-20">
        <div className="mx-auto max-w-7xl">
          <h2 aria-label="最新公告" className="w-fit text-4xl font-bold md:text-5xl">
            <HopText text="最新公告" icon="bell" />
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-8 text-ink-soft">
            维护、活动、版本更新和地图预览会集中发布在公告区。
          </p>
          {lead ? (
            <div className={cn("mt-8 grid gap-4", restAnnouncements.length > 0 && "lg:grid-cols-[1.35fr_1fr]")}>
              <AnnouncementCard announcement={lead} compact featured />
              {restAnnouncements.length ? (
                <div className="grid gap-4">
                  {restAnnouncements.map((announcement) => (
                    <AnnouncementCard key={announcement.id} announcement={announcement} compact />
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
          <Link href="/announcements" className="mt-6 inline-flex items-center gap-2 py-2 text-sm font-bold text-primary hover:underline">
            查看全部 <ArrowRight size={16} />
          </Link>
        </div>
      </MotionSection>

      <MotionSection className="px-4 pb-28 pt-20">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <figure className="relative min-h-[420px] overflow-hidden rounded-card">
            <Image
              src="/images/server/group-red-lantern.jpg"
              alt="玩家合照"
              fill
              sizes="(max-width: 1024px) 100vw, 42vw"
              className="object-cover"
            />
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#081230] via-[#081230]/80 to-transparent p-7 pt-24 text-[#f3f7ff]">
              <p className="text-2xl font-bold">把玩家故事留在这里。</p>
              <p className="mt-2 text-sm leading-7 text-[#d5dff5]">
                注册后可以发言、点赞，也可以进入个人空间发布公开或私密动态。
              </p>
            </figcaption>
          </figure>
          <div>
            <h2 aria-label="社区留言" className="w-fit text-4xl font-bold md:text-5xl">
              <HopText text="社区留言" icon="chat" />
            </h2>
            <div className="mt-6 divide-y divide-line">
              {communityPosts.slice(0, 3).map((post) => (
                <article key={post.id} className="py-6">
                  <h3 className="text-xl font-bold">{post.title}</h3>
                  <p className="mt-2 line-clamp-3 text-sm leading-7 text-ink-soft">{post.content}</p>
                  <p className="mt-3 flex gap-3 text-sm text-ink-faint">
                    <span>{post.authorName}</span>
                    <time dateTime={post.createdAt}>{formatDateTime(post.createdAt)}</time>
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </MotionSection>
    </main>
  );
}
