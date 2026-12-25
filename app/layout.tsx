import type { Metadata, Viewport } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { PageTransition } from "@/components/layout/PageTransition";
import { prefsBootScript } from "@/components/layout/prefs";
import { SkyEffects } from "@/components/effects/SkyEffects";
import { siteName } from "@/lib/data/site";

const siteDescription = "蓝水警尘梦，夜吟开草堂";

// 只加载一个拉丁可变字体（约 30 KB）；中文使用系统字体，不再下载上百个字体分片
const latin = Outfit({
  subsets: ["latin"],
  variable: "--font-latin",
  display: "swap"
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: `${siteName}官网`,
    template: `%s | ${siteName}`
  },
  description: siteDescription,
  icons: {
    icon: "/icon.png",
    apple: "/icon.png"
  },
  openGraph: {
    title: `${siteName}官网`,
    description: siteDescription,
    siteName,
    locale: "zh_CN",
    type: "website",
    images: ["/images/server/server-home-reading.jpg"]
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteName}官网`,
    description: siteDescription,
    images: ["/images/server/server-home-reading.jpg"]
  }
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#cfe4fb" },
    { media: "(prefers-color-scheme: dark)", color: "#0a1230" }
  ]
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN" className={latin.variable} data-theme="day" data-fx="on" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: prefsBootScript }} />
      </head>
      <body className="font-sans antialiased">
        <div className="sky" aria-hidden="true" />
        <SiteHeader />
        <PageTransition>{children}</PageTransition>
        <SiteFooter />
        <SkyEffects />
      </body>
    </html>
  );
}
