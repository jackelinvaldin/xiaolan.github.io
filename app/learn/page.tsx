import type { Metadata } from "next";
import { ViewTransition } from "react";
import { WordPeek } from "@/components/learn/WordPeek";
import { IntentLink } from "@/components/ui/IntentLink";
import { HopText } from "@/components/ui/HopText";
import { PageHeading } from "@/components/ui/PageHeading";
import { WORDS } from "@/lib/data/words";

export const metadata: Metadata = {
  title: "学习",
  description: "880 高频词 7 天背诵计划，翻卡自测，登录后同步进度。"
};

export default function LearnPage() {
  return (
    <main className="px-4 pb-24 pt-32">
      <div className="mx-auto max-w-7xl">
        <PageHeading label="LEARN" title="学习" icon="sprout">
          880 个高频词，7 天背完一遍。
        </PageHeading>

        <section id="words" className="panel mt-10 grid gap-8 p-6 md:p-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <div>
            <ViewTransition name="words-title" default="none" share="morph">
              <h2 aria-label="背单词" className="w-fit text-3xl font-bold md:text-4xl">
                <HopText text="背单词" icon="book" />
              </h2>
            </ViewTransition>
            <p className="mt-4 max-w-md leading-8 text-ink-soft">
              颉斌斌阅读 880 高频词，按 7 天计划拆好。翻卡自测，薄弱词会自动排队再背一遍，登录后进度同步保存。
            </p>
            <IntentLink href="/words" className="btn btn-primary mt-8">
              去背单词
            </IntentLink>
          </div>
          <WordPeek words={WORDS.slice(0, 6)} />
        </section>
      </div>
    </main>
  );
}
