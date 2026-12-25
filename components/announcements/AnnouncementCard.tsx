import { ViewTransition } from "react";
import { ArrowRight, PushPinSimple } from "@phosphor-icons/react/dist/ssr";
import { IntentLink } from "@/components/ui/IntentLink";
import { announcementTypeLabels } from "@/lib/data/announcements";
import type { Announcement } from "@/lib/data/types";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export function AnnouncementCard({
  announcement,
  compact = false,
  featured = false
}: {
  announcement: Announcement;
  compact?: boolean;
  featured?: boolean;
}) {
  return (
    <article className={cn("panel panel-hover flex flex-col p-6", featured && "md:p-9")}>
      <div className="flex items-center gap-3 text-sm">
        <span className="font-bold text-primary">{announcementTypeLabels[announcement.type]}</span>
        <time className="text-ink-faint" dateTime={announcement.publishedAt}>
          {formatDate(announcement.publishedAt)}
        </time>
        {announcement.pinned ? (
          <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-pink-tint px-2.5 py-1 text-xs font-bold text-pink">
            <PushPinSimple size={12} weight="fill" />
            置顶
          </span>
        ) : null}
      </div>
      <h3 className={cn("mt-4 font-bold leading-snug", featured ? "text-2xl md:text-4xl" : "text-xl")}>
        {/* 整张卡片都可点 */}
        <IntentLink full href={`/announcements/${announcement.id}`} className="after:absolute after:inset-0 after:rounded-card">
          <ViewTransition name={`announcement-${announcement.id}`} default="none" share="morph">
            <span className="inline-block">{announcement.title}</span>
          </ViewTransition>
        </IntentLink>
      </h3>
      <p className={cn("mt-3 leading-7 text-ink-soft", featured ? "text-base" : "text-sm", compact && !featured && "line-clamp-2")}>
        {announcement.summary}
      </p>
      <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-bold text-primary">
        查看详情 <ArrowRight size={15} />
      </span>
    </article>
  );
}
