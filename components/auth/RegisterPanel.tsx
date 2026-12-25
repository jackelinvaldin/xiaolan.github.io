"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus } from "@/components/ui/icons";
import { GlassPanel } from "@/components/layout/GlassPanel";
import { HopText } from "@/components/ui/HopText";

export function RegisterPanel() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, displayName, password })
      });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(data.error ?? "注册失败");
        return;
      }

      router.push("/profile");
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
        <UserPlus size={28} className="text-primary" />
        <div>
          <h1 aria-label="注册成员" className="w-fit text-3xl font-bold md:text-4xl">
            <HopText text="注册成员" icon="flower" />
          </h1>
          <p className="mt-2 text-sm text-ink-soft">注册账号会成为普通成员。管理员账号不开放注册。</p>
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
          <span className="field-label">显示昵称</span>
          <input
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            className="field h-12 rounded-box px-4"
          />
        </label>
        <label className="grid gap-2">
          <span className="field-label">密码</span>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            className="field h-12 rounded-box px-4"
          />
        </label>
        {error ? <p role="alert" className="rounded-box border border-bad/30 bg-bad-tint p-3 text-sm text-bad">{error}</p> : null}
        <button
          type="submit"
          disabled={loading}
          className="btn btn-primary"
        >
          {loading ? "注册中..." : "注册普通成员"}
        </button>
        <p className="text-sm text-ink-soft">
          已有账号？{" "}
          <Link href="/login" className="font-semibold text-primary">
            去登录
          </Link>
        </p>
      </form>
    </GlassPanel>
  );
}
