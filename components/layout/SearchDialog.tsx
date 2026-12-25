"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { FileText, FolderOpen, MagnifyingGlass, MapTrifold, UsersThree, X } from "@phosphor-icons/react";
import { announcements } from "@/lib/data/announcements";
import { communityPosts } from "@/lib/data/community";
import { resources } from "@/lib/data/resources";
import { serverGallery } from "@/lib/data/server-gallery";
import { teamMembers } from "@/lib/data/team";

const pageItems = [
  { title: "首页", description: "琢光绮梦官网入口", href: "/", type: "页面" },
  { title: "团队介绍", description: "开发者与成员名单", href: "/team", type: "页面" },
  { title: "服务器专区", description: "服务器沉浸式展示", href: "/server", type: "页面" },
  { title: "社区发言区", description: "玩家留言、点赞和回复", href: "/community", type: "页面" },
  { title: "公告列表", description: "维护、活动和更新通知", href: "/announcements", type: "页面" },
  { title: "学习", description: "880 高频词背诵计划", href: "/learn", type: "页面" },
  { title: "背单词", description: "颉斌斌阅读880高频词，7天背诵计划、翻卡自测、薄弱清仓与排行榜", href: "/words", type: "页面" },
  { title: "我的资源", description: "开源工具的源码和下载", href: "/resources", type: "页面" },
  { title: "个人空间", description: "成员动态和收藏入口", href: "/profile", type: "页面" }
];

const searchItems = [
  ...pageItems,
  ...resources.map((item) => ({
    title: item.title,
    description: `${item.repo}，${item.description}`,
    href: "/resources",
    type: "我的资源"
  })),
  ...announcements.map((item) => ({
    title: item.title,
    description: item.summary,
    href: `/announcements/${item.id}`,
    type: "公告"
  })),
  ...communityPosts.map((item) => ({
    title: item.title ?? "社区留言",
    description: item.content,
    href: "/community",
    type: "社区"
  })),
  ...serverGallery.map((item) => ({
    title: item.title,
    description: item.description,
    href: "/server/gallery",
    type: "服务器展示"
  })),
  ...teamMembers.map((item) => ({
    title: item.displayName,
    description: `${item.role}，${item.description}`,
    href: "/team",
    type: "成员"
  }))
];

const icons = {
  页面: FileText,
  公告: FileText,
  社区: MagnifyingGlass,
  服务器展示: MapTrifold,
  成员: UsersThree,
  我的资源: FolderOpen
};

/** 搜索弹层，连同搜索数据一起按需加载。 */
export default function SearchDialog({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState("");
  const keyword = useDeferredValue(query.trim().toLowerCase());
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const results = useMemo(() => {
    if (!keyword) return pageItems;
    return searchItems
      .filter((item) => `${item.title} ${item.description} ${item.type}`.toLowerCase().includes(keyword))
      .slice(0, 10);
  }, [keyword]);

  return (
    <dialog
      ref={dialogRef}
      aria-label="站内搜索"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="panel mt-24 w-[min(42rem,calc(100vw-2rem))] max-w-none overflow-hidden p-0"
    >
      <div className="flex items-center gap-3 border-b border-line p-3 pl-5">
        <MagnifyingGlass size={22} className="shrink-0 text-primary" />
        <input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="搜索关键词"
          placeholder="搜索公告、社区、服务器、团队"
          className="h-11 min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-faint"
        />
        <button type="button" aria-label="关闭搜索" className="icon-btn" onClick={() => dialogRef.current?.close()}>
          <X size={18} />
        </button>
      </div>

      <div className="max-h-[60dvh] overflow-y-auto overscroll-contain p-2">
        {results.length ? (
          results.map((item) => {
            const Icon = icons[item.type as keyof typeof icons] ?? FileText;
            return (
              <Link
                key={`${item.type}-${item.href}-${item.title}-${item.description}`}
                href={item.href}
                onClick={() => dialogRef.current?.close()}
                className="grid grid-cols-[44px_1fr] gap-3 rounded-box p-3 transition-colors hover:bg-tint focus-visible:bg-tint"
              >
                <span className="grid size-11 place-items-center rounded-box bg-tint text-primary">
                  <Icon size={20} weight="fill" />
                </span>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-baseline gap-2">
                    <span className="font-bold text-ink">{item.title}</span>
                    <span className="text-xs text-ink-faint">{item.type}</span>
                  </span>
                  <span className="mt-0.5 line-clamp-2 block text-sm leading-6 text-ink-soft">{item.description}</span>
                </span>
              </Link>
            );
          })
        ) : (
          <div className="px-6 py-12 text-center">
            <p className="text-lg font-bold text-ink">没有找到相关内容</p>
            <p className="mt-2 text-sm text-ink-soft">换个关键词试试，例如公告、星环、成员或地图。</p>
          </div>
        )}
      </div>
    </dialog>
  );
}
