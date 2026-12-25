import type { Metadata } from "next";
import { ResourceCard } from "@/components/resources/ResourceCard";
import { PageHeading } from "@/components/ui/PageHeading";
import { resources } from "@/lib/data/resources";

export const metadata: Metadata = {
  title: "我的资源",
  description: "我做的开源工具和资源，可以查看源码，也可以直接下载。"
};

export default function ResourcesPage() {
  return (
    <main className="px-4 pb-24 pt-32">
      <div className="mx-auto max-w-7xl">
        <PageHeading label="RESOURCES" title="我的资源" icon="gift">
          我做的开源工具都放在这里，可以查看源码，也可以直接下载。
        </PageHeading>
        <div className="mt-10 grid gap-6">
          {resources.map((resource, index) => (
            <ResourceCard key={resource.id} resource={resource} priority={index === 0} />
          ))}
        </div>
      </div>
    </main>
  );
}
