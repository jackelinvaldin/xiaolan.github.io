import { AirplaneTilt, DiscordLogo, GithubLogo, MapTrifold } from "@phosphor-icons/react/dist/ssr";
import { siteName, siteNameEn } from "@/lib/data/site";
import { IntentLink } from "@/components/ui/IntentLink";

const links = [
  { href: "/server", label: "服务器专区" },
  { href: "/server/gallery", label: "风景相册" },
  { href: "/community", label: "社区发言区" },
  { href: "/announcements", label: "公告列表" },
  { href: "/learn", label: "学习" },
  { href: "/resources", label: "我的资源" }
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-card px-4 py-14">
      <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-[1.4fr_1fr_auto]">
        <div>
          <p className="text-3xl font-bold">{siteName}</p>
          <p className="mt-2 text-sm text-ink-faint">{siteNameEn}</p>
          <p className="mt-5 text-sm text-ink-soft">蓝水警尘梦，夜吟开草堂。</p>
        </div>
        <div>
          <p className="font-bold">站点</p>
          <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm text-ink-soft">
            {links.map((link) => (
              <IntentLink key={link.href} href={link.href} className="w-fit hover:text-primary hover:underline">
                {link.label}
              </IntentLink>
            ))}
          </div>
        </div>
        <div>
          <p className="font-bold">连接</p>
          <div className="mt-3 flex gap-1 text-ink-faint">
            <span className="grid size-10 place-items-center">
              <DiscordLogo size={22} />
            </span>
            <span className="grid size-10 place-items-center">
              <GithubLogo size={22} />
            </span>
            <IntentLink href="/server/maps" aria-label="地图档案" title="地图档案" className="icon-btn">
              <MapTrifold size={22} />
            </IntentLink>
            <IntentLink href="/travel" aria-label="旅行沙盘" title="旅行沙盘 · 青甘小环线与济州岛" className="icon-btn">
              <AirplaneTilt size={22} />
            </IntentLink>
          </div>
        </div>
      </div>
    </footer>
  );
}
