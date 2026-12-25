import { CommunityFeed } from "@/components/community/CommunityFeed";
import { PageHeading } from "@/components/ui/PageHeading";
import { getCommunityPosts } from "@/lib/repository";

export const metadata = {
  title: "社区发言区"
};

export const dynamic = "force-dynamic";

export default async function CommunityPage() {
  const communityPosts = await getCommunityPosts();

  return (
    <main className="px-4 pb-24 pt-32">
      <section className="mx-auto max-w-7xl">
        <PageHeading label="COMMUNITY" title="社区发言区" icon="chat">
          游客可以浏览公开留言。登录成员可以发言、点赞和回复，管理员可以管理社区内容。
        </PageHeading>
        <div className="mt-10">
          <CommunityFeed initialPosts={communityPosts} />
        </div>
      </section>
    </main>
  );
}
