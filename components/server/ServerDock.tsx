"use client";

import { ArrowUp, Gift, Question, Ranking } from "@/components/ui/icons";
import { IntentLink } from "@/components/ui/IntentLink";

const actions = [
  { label: "福利中心", icon: Gift, href: "/announcements" },
  { label: "排行榜", icon: Ranking, href: "/words" },
  { label: "帮助中心", icon: Question, href: "/community" }
];

const item =
  "group relative grid size-11 place-items-center rounded-full text-ink-soft transition-[transform,background-color,color] duration-200 hover:-translate-x-1 hover:scale-110 hover:bg-tint hover:text-ink active:scale-95";

function Tip({ children }: { children: string }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute right-full mr-3 whitespace-nowrap rounded-full bg-card px-3 py-1.5 text-xs font-bold text-ink opacity-0 shadow-lift transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
    >
      {children}
    </span>
  );
}

export function ServerDock() {
  return (
    <div className="fixed right-4 top-1/2 z-40 hidden -translate-y-1/2 gap-1 rounded-full border border-line bg-card p-1.5 shadow-lift lg:grid">
      {actions.map(({ label, icon: Icon, href }) => (
        <IntentLink key={label} href={href} aria-label={label} className={item}>
          <Icon size={20} />
          <Tip>{label}</Tip>
        </IntentLink>
      ))}
      <button type="button" aria-label="回到顶部" className={item} onClick={() => window.scrollTo({ top: 0 })}>
        <ArrowUp size={20} />
        <Tip>回到顶部</Tip>
      </button>
    </div>
  );
}
