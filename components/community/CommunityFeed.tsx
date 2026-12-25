"use client";

import { memo, useCallback, useMemo, useState } from "react";
import { ChatCircleText, Heart, PaperPlaneTilt, PushPinSimple } from "@/components/ui/icons";
import { ActionButton } from "@/components/ActionButton";
import { useMockSession } from "@/components/auth/useMockSession";
import { canCreatePost, roleLabels } from "@/lib/auth";
import { categoryLabels } from "@/lib/data/community";
import type { CommunityCategory, CommunityPost, CommunityReply } from "@/lib/data/types";
import { formatDateTime } from "@/lib/format";

export function CommunityFeed({ initialPosts }: { initialPosts: CommunityPost[] }) {
  const { role, ready } = useMockSession();
  const [posts, setPosts] = useState(initialPosts);
  const canPost = canCreatePost(role);

  const sortedPosts = useMemo(
    () => [...posts].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned))),
    [posts]
  );

  const addPost = useCallback((post: CommunityPost) => setPosts((current) => [post, ...current]), []);
  const patchPost = useCallback(
    (id: string, patch: (post: CommunityPost) => CommunityPost) =>
      setPosts((current) => current.map((item) => (item.id === id ? patch(item) : item))),
    []
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[0.75fr_1.25fr] lg:items-start">
      <aside className="panel p-6 lg:sticky lg:top-28">
        <div className="flex items-center gap-3">
          <ChatCircleText size={28} className="text-primary" />
          <div>
            <p className="text-sm text-ink-soft">当前身份</p>
            <p className="text-xl font-bold">{ready ? roleLabels[role] : "读取中"}</p>
          </div>
        </div>
        {canPost ? (
          <Composer onCreated={addPost} />
        ) : (
          <div className="mt-6 rounded-box bg-tint p-5">
            <p className="text-sm leading-7 text-ink-soft">游客可以浏览公开留言，但不能发言、点赞或回复。</p>
            <ActionButton href="/login" className="mt-4">
              登录后发言
            </ActionButton>
          </div>
        )}
      </aside>

      <div className="grid gap-4">
        {sortedPosts.length ? (
          sortedPosts.map((post) => <PostCard key={post.id} post={post} canPost={canPost} onPatch={patchPost} />)
        ) : (
          <div className="panel px-6 py-14 text-center">
            <p className="text-lg font-bold">还没有人留言</p>
            <p className="mt-2 text-sm text-ink-soft">登录后写下第一条吧。</p>
          </div>
        )}
      </div>
    </div>
  );
}

/** 输入状态留在表单内部，打字时不会牵动整条留言列表。 */
function Composer({ onCreated }: { onCreated: (post: CommunityPost) => void }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState<CommunityCategory>("chat");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submitPost(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!content.trim()) return;

    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          category
        })
      });
      const data = (await response.json()) as { data?: CommunityPost; error?: string };
      if (!response.ok || !data.data) {
        throw new Error(data.error ?? "发布失败");
      }

      onCreated(data.data);
      setTitle("");
      setContent("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "发布失败");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="mt-6 grid gap-4" onSubmit={submitPost}>
      <label className="grid gap-2">
        <span className="field-label">标题</span>
        <input value={title} onChange={(event) => setTitle(event.target.value)} className="field h-12 rounded-box px-4" />
      </label>
      <label className="grid gap-2">
        <span className="field-label">分区</span>
        <select
          value={category}
          onChange={(event) => setCategory(event.target.value as CommunityCategory)}
          className="field field-select h-12 rounded-box px-4"
        >
          {Object.entries(categoryLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-2">
        <span className="field-label">内容</span>
        <textarea
          value={content}
          onChange={(event) => setContent(event.target.value)}
          rows={5}
          className="field rounded-box px-4 py-3"
        />
      </label>
      <button type="submit" disabled={pending} className="btn btn-primary">
        <PaperPlaneTilt size={18} weight="fill" />
        {pending ? "发布中..." : "发布留言"}
      </button>
      {error ? (
        <p role="alert" className="text-sm text-bad">
          {error}
        </p>
      ) : null}
    </form>
  );
}

type PostCardProps = {
  post: CommunityPost;
  canPost: boolean;
  onPatch: (id: string, patch: (post: CommunityPost) => CommunityPost) => void;
};

const PostCard = memo(function PostCard({ post, canPost, onPatch }: PostCardProps) {
  const [draft, setDraft] = useState("");
  const [replying, setReplying] = useState(false);
  const [likedCount, setLikedCount] = useState(0);
  const [error, setError] = useState("");

  async function likePost() {
    if (!canPost) return;
    setError("");
    try {
      const response = await fetch(`/api/community/${post.id}/like`, { method: "POST" });
      const data = (await response.json()) as { likes?: number; error?: string };
      if (!response.ok || typeof data.likes !== "number") {
        throw new Error(data.error ?? "点赞失败");
      }
      const likes = data.likes;
      onPatch(post.id, (item) => ({ ...item, likes }));
      setLikedCount((value) => value + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "点赞失败");
    }
  }

  async function submitReply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!canPost || !content) return;

    setReplying(true);
    setError("");
    try {
      const response = await fetch(`/api/community/${post.id}/replies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content })
      });
      const data = (await response.json()) as { data?: CommunityReply; replies?: number; error?: string };
      if (!response.ok || !data.data || typeof data.replies !== "number") {
        throw new Error(data.error ?? "回复失败");
      }
      const reply = data.data;
      const replies = data.replies;
      onPatch(post.id, (item) => ({ ...item, replies, replyItems: [...(item.replyItems ?? []), reply] }));
      setDraft("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "回复失败");
    } finally {
      setReplying(false);
    }
  }

  return (
    <article className="panel cv-auto p-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-faint">
        <span className="font-bold text-ink">{post.authorName}</span>
        <span>{categoryLabels[post.category]}</span>
        <time dateTime={post.createdAt}>{formatDateTime(post.createdAt)}</time>
        {post.pinned ? (
          <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-pink-tint px-2.5 py-1 text-xs font-bold text-pink">
            <PushPinSimple size={12} weight="fill" />
            置顶
          </span>
        ) : null}
      </div>
      <h2 className="mt-3 text-xl font-bold">{post.title}</h2>
      <p className="mt-2 whitespace-pre-line leading-7 text-ink-soft">{post.content}</p>

      <div className="mt-4 flex items-center gap-4 text-sm text-ink-soft">
        <button
          type="button"
          disabled={!canPost}
          aria-label={`点赞，当前 ${post.likes}`}
          data-sfx="star"
          onClick={() => void likePost()}
          className="-ml-3 inline-flex min-h-10 items-center gap-2 rounded-full px-3 transition-colors hover:bg-pink-tint hover:text-pink disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-ink-soft"
        >
          <span key={likedCount} className={likedCount ? "pop text-pink" : undefined}>
            <Heart size={18} weight={likedCount ? "fill" : "regular"} />
          </span>
          {post.likes}
        </button>
        <span>回复 {post.replies}</span>
      </div>

      {post.replyItems?.length ? (
        <div className="mt-4 grid gap-4 rounded-box bg-tint p-4">
          {post.replyItems.map((reply) => (
            <div key={reply.id}>
              <div className="flex flex-wrap items-center gap-2 text-xs text-ink-soft">
                <span className="font-bold text-ink">{reply.authorName}</span>
                <time dateTime={reply.createdAt}>{formatDateTime(reply.createdAt)}</time>
              </div>
              <p className="mt-1 text-sm leading-6 text-ink-soft">{reply.content}</p>
            </div>
          ))}
        </div>
      ) : null}

      {canPost ? (
        <form className="mt-4 flex gap-2" onSubmit={submitReply}>
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            aria-label={`回复${post.authorName}`}
            placeholder="写一条回复"
            className="field min-h-11 min-w-0 flex-1 rounded-box px-4 text-sm"
          />
          <button type="submit" disabled={replying || !draft.trim()} className="btn btn-ghost btn-sm min-h-11">
            <PaperPlaneTilt size={16} weight="fill" />
            {replying ? "回复中" : "回复"}
          </button>
        </form>
      ) : null}
      {error ? (
        <p role="alert" className="mt-3 text-sm text-bad">
          {error}
        </p>
      ) : null}
    </article>
  );
});
