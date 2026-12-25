import Image from "next/image";
import { DownloadSimple, GithubLogo } from "@phosphor-icons/react/dist/ssr";
import type { Resource } from "@/lib/data/resources";

export function ResourceCard({ resource, priority = false }: { resource: Resource; priority?: boolean }) {
  return (
    <article className="panel grid overflow-hidden lg:grid-cols-[1.35fr_1fr]">
      <Image
        src={resource.image.src}
        alt={resource.image.alt}
        width={resource.image.width}
        height={resource.image.height}
        priority={priority}
        sizes="(max-width: 1024px) 100vw, 740px"
        className="size-full object-cover"
      />
      <div className="flex flex-col justify-center p-6 md:p-10">
        <h2 className="text-3xl font-bold">{resource.title}</h2>
        <p className="mt-1 font-medium text-primary">{resource.repo}</p>
        <p className="mt-5 leading-8 text-ink-soft">{resource.description}</p>
        <p className="mt-3 text-sm text-ink-faint">{resource.platforms}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href={resource.repoUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
            <GithubLogo size={18} weight="fill" /> 查看仓库
          </a>
          {resource.downloadUrl ? (
            <a href={resource.downloadUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
              <DownloadSimple size={18} /> 下载安装包
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}
