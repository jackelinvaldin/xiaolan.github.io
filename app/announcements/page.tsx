import { AnnouncementBoard } from "@/components/announcements/AnnouncementBoard";
import { PageHeading } from "@/components/ui/PageHeading";
import { getAnnouncements } from "@/lib/repository";

export const metadata = {
  title: "公告列表"
};

export const dynamic = "force-dynamic";

export default async function AnnouncementsPage() {
  const announcements = await getAnnouncements();

  return (
    <main className="px-4 pb-24 pt-32">
      <section className="mx-auto max-w-7xl">
        <PageHeading label="ANNOUNCEMENTS" title="公告列表" icon="bell">
          维护、活动、版本更新、社区规则、招募和重要通知都会在这里集中展示。
        </PageHeading>
        <AnnouncementBoard announcements={announcements} />
      </section>
    </main>
  );
}
