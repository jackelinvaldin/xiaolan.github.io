export type Resource = {
  id: string;
  /** 中文名 */
  title: string;
  /** GitHub 仓库名 */
  repo: string;
  description: string;
  platforms: string;
  repoUrl: string;
  downloadUrl?: string;
  image: { src: string; alt: string; width: number; height: number };
};

/** 「我的资源」页。新增资源时在数组里加一项，截图放到 public/images/resources。 */
export const resources: Resource[] = [
  {
    id: "xianying",
    title: "显影",
    repo: "Xianying",
    description:
      "把 HTML 或 SVG 动画逐帧导出为 MP4、GIF 或 PNG 序列。做课件时，可以只截取一章，加上自己的讲解，再把视频放进 PPT。",
    platforms: "Windows 10 / 11 x64，需 Edge 或 Chrome",
    repoUrl: "https://github.com/jackelinvaldin/Xianying",
    downloadUrl: "https://github.com/jackelinvaldin/Xianying/releases/latest/download/Xianying-Setup-x64.exe",
    image: {
      src: "/images/resources/xianying.jpg",
      alt: "显影正在预览《星海航行》，下方是章节和时间轴，右侧可设置导出格式与帧率",
      width: 1320,
      height: 850
    }
  },
  {
    id: "file-fingerprint",
    title: "文件指纹",
    repo: "FileFingerprint",
    description:
      "改了名字、换了目录的文件，也能按内容找出副本。裁剪、压缩过的照片可以用离线 AI 比对，扫描都在本机完成。",
    platforms: "支持 Windows 10 / 11 和 Android 8.0 以上",
    repoUrl: "https://github.com/jackelinvaldin/FileFingerprint",
    downloadUrl: "https://github.com/jackelinvaldin/FileFingerprint/releases",
    image: {
      src: "/images/resources/file-fingerprint.jpg",
      alt: "文件指纹的扫描首页，左侧是选择文件夹按钮，右侧是蓝色指纹图案",
      width: 1320,
      height: 850
    }
  }
];
