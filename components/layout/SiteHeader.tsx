"use client";

import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Bell, House, List, UserCircle, X } from "@/components/ui/icons";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { siteName } from "@/components/layout/site-name";
import { PrefButtons } from "@/components/layout/PrefButtons";
import { SiteSearch } from "@/components/layout/SiteSearch";
import { IntentLink } from "@/components/ui/IntentLink";

const navItems = [
  { href: "/", label: "首页" },
  { href: "/team", label: "团队" },
  { href: "/server", label: "服务器" },
  { href: "/community", label: "社区" },
  { href: "/announcements", label: "公告" },
  { href: "/learn", label: "学习" },
  { href: "/resources", label: "我的资源" },
  { href: "/profile", label: "个人空间" }
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    // 背单词属于学习板块，网址仍是 /words
    if (href === "/learn" && pathname.startsWith("/words")) return true;
    return pathname.startsWith(href);
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-4">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 rounded-full border border-line bg-card pl-3 pr-3 shadow-lift">
        <IntentLink href="/" className="flex shrink-0 items-center gap-2.5 rounded-full pr-2">
          <span className="grid size-10 place-items-center rounded-box bg-primary text-on-primary">
            <House size={18} weight="fill" />
          </span>
          <span className="text-base font-bold">{siteName}</span>
        </IntentLink>

        <nav aria-label="主导航" className="mx-auto hidden items-center gap-0.5 lg:flex">
          {navItems.map((item) => {
            const active = isActive(item.href);
            return (
              <IntentLink
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-full px-3.5 py-2 text-sm transition-colors duration-200",
                  active ? "bg-tint font-bold text-primary" : "text-ink-soft hover:bg-tint hover:text-ink"
                )}
              >
                {item.label}
              </IntentLink>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center lg:ml-0">
          <button
            type="button"
            aria-label="返回上一步"
            title="返回上一步"
            className="icon-btn"
            onClick={() => router.back()}
          >
            <ArrowLeft size={19} />
          </button>
          <SiteSearch />
          <span className="hidden items-center sm:flex">
            <PrefButtons />
            <IntentLink href="/announcements" aria-label="通知" title="查看公告" className="icon-btn">
              <Bell size={19} />
            </IntentLink>
            <IntentLink href="/login" aria-label="用户头像" title="登录" className="icon-btn !text-primary">
              <UserCircle size={26} weight="fill" />
            </IntentLink>
          </span>
          <button
            type="button"
            aria-label={open ? "关闭菜单" : "打开菜单"}
            aria-expanded={open}
            className="icon-btn lg:hidden"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={20} /> : <List size={20} />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="panel rise mx-auto mt-2 max-w-7xl p-3 lg:hidden">
          <nav aria-label="移动导航" className="grid grid-cols-2 gap-1">
            {navItems.map((item) => {
              const active = isActive(item.href);
              return (
                <IntentLink
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className={cn("rounded-box px-4 py-3 text-sm", active ? "bg-tint font-bold text-primary" : "text-ink-soft")}
                >
                  {item.label}
                </IntentLink>
              );
            })}
            <IntentLink href="/login" onClick={() => setOpen(false)} className="rounded-box px-4 py-3 text-sm text-ink-soft">
              登录
            </IntentLink>
          </nav>
          <div className="mt-2 flex items-center justify-between border-t border-line px-2 pt-2 text-sm text-ink-soft sm:hidden">
            昼夜与特效
            <span className="flex">
              <PrefButtons />
            </span>
          </div>
        </div>
      ) : null}
    </header>
  );
}
