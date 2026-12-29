import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      { source: "/travel/qinggan", destination: "/travel/qinggan.html" },
      { source: "/travel/jeju", destination: "/travel/jeju.html" },
      { source: "/favicon.ico", destination: "/icon.png" }
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    // 站内图片不会原地改内容，优化结果缓存 31 天，减少重复转码的等待
    minimumCacheTTL: 2678400
  },
  experimental: {
    // 页面切换使用浏览器原生的 View Transition，不支持的浏览器直接切换
    viewTransition: true,
    optimizePackageImports: ["@phosphor-icons/react"]
  }
};

export default nextConfig;
