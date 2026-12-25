"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BookmarkSimple, Eye, LockSimple, PaperPlaneTilt, ShieldCheck, UserCircle } from "@/components/ui/icons";
import { ActionButton } from "@/components/ActionButton";
import { useMockSession } from "@/components/auth/useMockSession";
import { GlassPanel } from "@/components/layout/GlassPanel";
import { canAccessAdmin, canAccessProfile, roleLabels } from "@/lib/auth";
import type { ProfilePost, Visibility } from "@/lib/data/types";
import { formatDateTime } from "@/lib/format";

export function ProfileSpace({ initialPosts }: { initialPosts: ProfilePost[] }) {
  const router = useRouter();
  const { role, displayName, logout, ready } = useMockSession();
  const [posts, setPosts] = useState(initialPosts);
  const [content, setContent] = useState("");
  const [visibility, setVisibility] = useState<Visibility>("public");
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [adminNotice, setAdminNotice] = useState("");

  useEffect(() => {
    if (!ready || !canAccessProfile(role)) return;

    let active = true;
    setLoadingPosts(true);
    setError("");
    fetch("/api/profile-posts", { cache: "no-store" })
      .then(async (response) => {
        const data = (await response.json()) as { data?: ProfilePost[]; error?: string };
        if (!response.ok || !data.data) {
          throw new Error(data.error ?? "动态读取失败");
        }
        if (active) setPosts(data.data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "动态读取失败");
      })
      .finally(() => {
        if (active) setLoadingPosts(false);
      });

    return () => {
      active = false;
    };
  }, [ready, role]);

  if (!ready) {
    return <GlassPanel className="p-8">正在读取个人空间状态...</GlassPanel>;
  }

  if (!canAccessProfile(role)) {
    return (
      <GlassPanel className="mx-auto max-w-3xl p-8">
        <UserCircle size={36} className="text-primary" />
        <h1 className="mt-5 text-4xl font-bold">请先登录</h1>
        <p className="mt-4 text-base leading-8 text-ink-soft">
          登录后可以进入个人空间，发布动态、收藏内容并管理自己的主页。
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <ActionButton href="/login">去登录</ActionButton>
          <ActionButton href="/register" variant="ghost">
            注册成员
          </ActionButton>
        </div>
      </GlassPanel>
    );
  }

  async function submitPost(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!content.trim()) return;

    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/profile-posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: content.trim(), visibility })
      });
      const data = (await response.json()) as { data?: ProfilePost; error?: string };
      if (!response.ok || !data.data) {
        throw new Error(data.error ?? "动态发布失败");
      }
      setPosts((current) => [data.data!, ...current]);
      setContent("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "动态发布失败");
    } finally {
      setPending(false);
    }
  }

  function openAdmin() {
    if (canAccessAdmin(role)) {
      router.push("/admin");
      return;
    }
    setAdminNotice("当前账号无管理员权限，无法进入管理后台。");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
      <div className="grid gap-6">
        <GlassPanel className="overflow-hidden">
          <div className="relative h-44 sm:h-52">
            <Image
              src="/images/server/group-red-lantern.jpg"
              alt="个人空间封面"
              fill
              decoding="async"
              sizes="(max-width: 1024px) 100vw, 42vw"
              className="object-cover object-center"
            />
          </div>
          <div className="p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <div className="grid size-24 shrink-0 place-items-center rounded-card border border-line bg-primary text-on-primary">
                <UserCircle size={52} weight="fill" />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-4xl font-bold">{displayName}</h1>
                <p className="mt-2 text-sm text-primary">{roleLabels[role]}</p>
                <p className="mt-4 text-sm leading-7 text-ink-soft">
                  这里会收纳个人动态、收藏内容、服务器记录和建筑作品。
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={openAdmin}
                    className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line bg-card px-4 text-sm font-semibold text-ink transition hover:bg-tint active:scale-[0.985]"
                  >
                    <ShieldCheck size={17} />
                    管理员管理
                  </button>
                  <button
                    type="button"
                    onClick={logout}
                    className="rounded-full border border-line bg-card px-4 py-2 text-sm font-semibold text-ink-soft transition hover:bg-tint"
                  >
                    退出登录
                  </button>
                </div>
                {adminNotice ? (
                  <p className="mt-4 rounded-box border border-bad/30 bg-bad-tint px-4 py-3 text-sm font-semibold text-bad">
                    {adminNotice}
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        </GlassPanel>

        <GlassPanel className="p-6">
          <div className="flex items-center gap-3">
            <BookmarkSimple size={24} className="text-pink" />
            <h2 className="text-2xl font-bold">我的收藏</h2>
          </div>
          <div className="mt-5 grid gap-3 text-sm text-ink-soft">
            <span className="rounded-box border border-line bg-card p-4">星环之境地图档案</span>
            <span className="rounded-box border border-line bg-card p-4">夏夜共建活动公告</span>
            <span className="rounded-box border border-line bg-card p-4">雪境原野巡礼路线</span>
          </div>
        </GlassPanel>
      </div>

      <div className="grid gap-5">
        <GlassPanel className="p-6">
          <h2 className="text-2xl font-bold">发布动态</h2>
          <form className="mt-5 grid gap-4" onSubmit={submitPost}>
            <label className="grid gap-2">
              <span className="field-label">动态内容</span>
              <textarea
                value={content}
                onChange={(event) => setContent(event.target.value)}
                rows={4}
                className="field rounded-box px-4 py-3"
              />
            </label>
            <label className="grid gap-2">
              <span className="field-label">可见性</span>
              <select
                value={visibility}
                onChange={(event) => setVisibility(event.target.value as Visibility)}
                className="field field-select h-12 rounded-box px-4"
              >
                <option value="public">公开</option>
                <option value="private">私密</option>
              </select>
            </label>
            <button
              type="submit"
              disabled={pending}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-5 font-bold text-on-primary transition disabled:cursor-not-allowed disabled:opacity-60"
            >
              <PaperPlaneTilt size={18} weight="fill" />
              {pending ? "发布中..." : "发布动态"}
            </button>
            {error ? <p className="text-sm text-pink">{error}</p> : null}
          </form>
        </GlassPanel>

        {loadingPosts ? <GlassPanel className="p-6 text-ink-soft">正在读取动态...</GlassPanel> : null}

        {posts.map((post) => (
          <article key={post.id} className="panel panel-hover rounded-card p-5">
            <div className="flex items-center justify-between gap-3 text-sm text-ink-faint">
              <span>{formatDateTime(post.createdAt)}</span>
              <span className="chip inline-flex items-center gap-2 rounded-full px-3 py-1">
                {post.visibility === "public" ? <Eye size={15} /> : <LockSimple size={15} />}
                {post.visibility === "public" ? "公开" : "私密"}
              </span>
            </div>
            <p className="mt-4 text-base leading-8 text-ink-soft">{post.content}</p>
            {post.imageUrl ? (
              <div className="relative mt-5 aspect-video overflow-hidden rounded-card">
                <Image
                  src={post.imageUrl}
                  alt="动态配图"
                  fill
                  loading="lazy"
                  decoding="async"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
            ) : null}
          </article>
        ))}
      </div>
    </div>
  );
}
