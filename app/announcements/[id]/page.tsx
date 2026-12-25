import Link from "next/link";
import { ViewTransition } from "react";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { GlassPanel } from "@/components/layout/GlassPanel";
import { ArticleReader } from "@/components/reader/ArticleReader";
import { HopText } from "@/components/ui/HopText";
import { announcementTypeLabels } from "@/lib/data/announcements";
import { formatDate } from "@/lib/format";
import { getAnnouncementById } from "@/lib/repository";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const announcement = await getAnnouncementById(id);
  return {
    title: announcement?.title ?? "公告详情"
  };
}

export default async function AnnouncementDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const announcement = await getAnnouncementById(id);

  if (!announcement) {
    return (
      <main className="px-4 pb-24 pt-32">
        <section className="mx-auto max-w-3xl">
          <Link href="/announcements" className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
            <ArrowLeft size={16} />
            返回公告列表
          </Link>
          <GlassPanel className="mt-8 p-8 text-center md:p-12">
            <p className="text-sm font-semibold tracking-[0.18em] text-pink">ANNOUNCEMENT</p>
            <h1 className="mt-4 text-4xl font-bold text-ink">公告不存在或已被删除</h1>
            <p className="mt-4 text-base leading-8 text-ink-soft">
              这条公告可能已经被删除，或者链接地址有误。可以返回公告列表查看最新内容。
            </p>
            <div className="mt-8">
              <Link
                href="/announcements"
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-line bg-card px-6 font-bold text-ink transition hover:bg-tint"
              >
                返回公告列表
              </Link>
            </div>
          </GlassPanel>
        </section>
      </main>
    );
  }

  return (
    <main className="px-4 pb-24 pt-32">
      <article className="mx-auto max-w-4xl">
        <Link href="/announcements" className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
          <ArrowLeft size={16} />
          返回公告列表
        </Link>
        <GlassPanel className="mt-8 p-7 md:p-10">
          <div className="flex flex-wrap items-center gap-3 text-sm text-ink-soft">
            <span className="chip rounded-full px-3 py-1 font-semibold">
              {announcementTypeLabels[announcement.type]}
            </span>
            <time dateTime={announcement.publishedAt}>{formatDate(announcement.publishedAt)}</time>
            <span>{announcement.authorName}</span>
          </div>
          <ViewTransition name={`announcement-${announcement.id}`} default="none" share="morph">
            <h1
              aria-label={announcement.title}
              className="mt-6 w-fit text-4xl font-bold leading-tight tracking-[-0.02em] text-ink md:text-6xl"
            >
              <HopText text={announcement.title} />
            </h1>
          </ViewTransition>
          <ArticleReader summary={announcement.summary} content={announcement.content} />
        </GlassPanel>
      </article>
    </main>
  );
}
