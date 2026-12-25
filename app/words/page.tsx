import type { Metadata } from "next";
import { IntentLink } from "@/components/ui/IntentLink";
import { PageHeading } from "@/components/ui/PageHeading";
import { WordsModule } from "@/components/words/WordsModule";

export const metadata: Metadata = {
  title: "背单词",
  description:
    "颉斌斌阅读880高频词背诵模块：7天计划（Day 1-3 各140词、Day 4-6 各120词、Day 7 100词加薄弱清仓）、翻卡自测、进度云端保存与动态排行榜。",
  keywords: ["背单词", "880高频词", "颉斌斌", "考研英语", "词汇", "排行榜"],
  openGraph: {
    title: "背单词 | 琢光绮梦",
    description: "880 高频词 7 天背完：翻卡自测、薄弱清仓、登录同步进度，还有大家一起冲的排行榜。"
  }
};

export default function WordsPage() {
  return (
    <main className="px-4 pb-24 pt-32">
      <section className="mx-auto max-w-7xl">
        <PageHeading
          label={
            <>
              <IntentLink href="/learn" className="text-primary hover:underline">
                学习
              </IntentLink>{" "}
              / 背单词
            </>
          }
          title="背单词"
          icon="book"
          morph="words-title"
        >
          颉斌斌阅读 880 高频词，按 7 天计划拆好：翻卡自测、标记记住 / 模糊 / 没记住，薄弱词自动排队回炉。
          登录后进度同步保存、永不丢失，还能和大家一起冲排行榜。
        </PageHeading>
        <div className="mt-10">
          <WordsModule />
        </div>
      </section>
    </main>
  );
}
