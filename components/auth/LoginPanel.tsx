"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SignIn } from "@/components/ui/icons";
import { GlassPanel } from "@/components/layout/GlassPanel";
import type { UserRole } from "@/lib/data/types";
import { HopText } from "@/components/ui/HopText";

export function LoginPanel() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      const data = (await response.json()) as { error?: string; user?: { role: UserRole } };

      if (!response.ok || !data.user) {
        setError(data.error ?? "登录失败");
        return;
      }

      router.push(data.user.role === "admin" ? "/admin" : "/profile");
      router.refresh();
    } catch {
      setError("网络异常，请稍后再试");
    } finally {
      setLoading(false);
    }
  }

  return (
    <GlassPanel className="mx-auto max-w-lg p-6 md:p-9">
      <div className="flex items-center gap-3">
        <SignIn size={28} className="text-primary" />
        <div>
          <h1 aria-label="登录" className="w-fit text-3xl font-bold md:text-4xl">
            <HopText text="登录" icon="moon" />
          </h1>
          <p className="mt-2 text-sm text-ink-soft">成员登录后可以留言和发布动态，管理员可以发布公告。</p>
        </div>
      </div>
      <form className="mt-8 grid gap-5" onSubmit={submit}>
        <label className="grid gap-2">
          <span className="field-label">用户名</span>
          <input
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="username"
            className="field h-12 rounded-box px-4"
          />
        </label>
        <label className="grid gap-2">
          <span className="field-label">密码</span>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            className="field h-12 rounded-box px-4"
          />
        </label>
        {error ? <p role="alert" className="rounded-box border border-bad/30 bg-bad-tint p-3 text-sm text-bad">{error}</p> : null}
        <button
          type="submit"
          disabled={loading}
          className="btn btn-primary"
        >
          {loading ? "登录中..." : "登录"}
        </button>
        <p className="text-sm text-ink-soft">
          没有账号？{" "}
          <Link href="/register" className="font-semibold text-primary">
            注册普通成员
          </Link>
        </p>
      </form>
    </GlassPanel>
  );
}
