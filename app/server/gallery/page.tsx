import { GalleryExplorer } from "@/components/server/GalleryExplorer";
import { PageHeading } from "@/components/ui/PageHeading";
import { galleryCategoryLabels, serverGallery } from "@/lib/data/server-gallery";
import type { ServerGalleryItem } from "@/lib/data/types";

export const metadata = {
  title: "服务器相册"
};

export default function ServerGalleryPage() {
  const categories = Object.entries(galleryCategoryLabels).map(([value, label]) => ({
    value: value as ServerGalleryItem["category"],
    label
  }));

  return (
    <main className="px-4 pb-24 pt-32">
      <section className="mx-auto max-w-7xl">
        <PageHeading label="GALLERY" title="服务器图片与风景相册" icon="picture">
          整理玩家合照、活动现场、主城建筑、自然风景、未来地图和生存发展截图。
        </PageHeading>
        <GalleryExplorer items={serverGallery} categories={categories} />
      </section>
    </main>
  );
}
