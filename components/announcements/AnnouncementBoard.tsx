"use client";

import { useMemo, useState } from "react";
import { AnnouncementCard } from "@/components/announcements/AnnouncementCard";
import { announcementTypeLabels } from "@/lib/data/announcements";
import type { Announcement, AnnouncementType } from "@/lib/data/types";

type Filter = "all" | AnnouncementType;

export function AnnouncementBoard({ announcements }: { announcements: Announcement[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const visible = useMemo(
    () => (filter === "all" ? announcements : announcements.filter((item) => item.type === filter)),
    [announcements, filter]
  );
  const chips: [Filter, string][] = [["all", "全部"], ...(Object.entries(announcementTypeLabels) as [AnnouncementType, string][])];

  return (
    <>
      <div role="group" aria-label="按类型筛选公告" className="mt-8 flex flex-wrap gap-2">
        {chips.map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
            className="chip px-4 py-2 text-sm font-medium transition-[background-color,transform] active:scale-95"
          >
            {label}
          </button>
        ))}
      </div>
      {visible.length ? (
        <div key={filter} className="page-enter mt-8 grid gap-4 md:grid-cols-2">
          {visible.map((announcement, index) => (
            // 总数为奇数时让第一条横跨整行，网格不留空位
            <div key={announcement.id} className={index === 0 && visible.length % 2 === 1 ? "grid md:col-span-2" : "grid"}>
              <AnnouncementCard announcement={announcement} featured={index === 0 && visible.length % 2 === 1} />
            </div>
          ))}
        </div>
      ) : (
        <div className="panel mt-8 px-6 py-14 text-center">
          <p className="text-lg font-bold">这个分类还没有公告</p>
          <p className="mt-2 text-sm text-ink-soft">可以切回「全部」看看其他消息。</p>
        </div>
      )}
    </>
  );
}
