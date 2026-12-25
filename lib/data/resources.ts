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
