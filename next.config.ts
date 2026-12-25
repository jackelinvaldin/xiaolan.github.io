import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    // 站内图片不会原地改内容，优化结果缓存 31 天，减少重复转码的等待
    minimumCacheTTL: 2678400
  },
  experimental: {
    optimizePackageImports: ["@phosphor-icons/react"]
  }
};

export default nextConfig;
