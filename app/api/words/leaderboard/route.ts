import { NextResponse } from "next/server";
import { hasDatabase, prisma } from "@/lib/db/prisma";
import { getCurrentUser } from "@/lib/server/session";
import { currentStreak } from "@/lib/server/words";

export const dynamic = "force-dynamic";

/**
 * Dynamic leaderboard: everyone who has logged in AND started memorizing
 * (at least one saved word progress row). Fresh from the DB on every view.
 * Login required — guests get 401 so the client can prompt sign-in.
 */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录后查看排行榜" }, { status: 401 });
  }
  if (!hasDatabase()) {
    return NextResponse.json({ error: "服务器尚未配置数据库" }, { status: 503 });
  }

  const grouped = await prisma.wordProgress.groupBy({
    by: ["userId", "status"],
    _count: { _all: true }
  });
  const starterIds = [...new Set(grouped.map((row) => row.userId))];
  if (!starterIds.length) {
    return NextResponse.json({ data: [], me: user.id, total: 880 });
  }

  const [users, profiles, favourites] = await Promise.all([
    prisma.user.findMany({
      where: { id: { in: starterIds }, disabled: false },
      select: { id: true, username: true, displayName: true, avatarUrl: true }
    }),
    prisma.wordProfile.findMany({ where: { userId: { in: starterIds } } }),
    prisma.wordProgress.groupBy({
      by: ["userId"],
      where: { userId: { in: starterIds }, favourite: true },
      _count: { _all: true }
    })
  ]);

  const profileMap = new Map(profiles.map((p) => [p.userId, p]));
  const favMap = new Map(favourites.map((f) => [f.userId, f._count._all]));

  const entries = users.map((u) => {
    const mine = grouped.filter((row) => row.userId === u.id);
    const byStatus = (s: string) => mine.find((row) => row.status === s)?._count._all ?? 0;
    const known = byStatus("known");
    const fuzzy = byStatus("fuzzy");
    const unknown = byStatus("unknown");
    const marked = known + fuzzy + unknown;
    const profile = profileMap.get(u.id);
    return {
      userId: u.id,
      username: u.username,
      displayName: u.displayName,
      avatarUrl: u.avatarUrl,
      known,
      fuzzy,
      unknown,
      marked,
      favourites: favMap.get(u.id) ?? 0,
      percent: Math.round((marked / 880) * 1000) / 10,
      barColor: profile?.barColor ?? "#82c7ff",
      streak: profile ? currentStreak(profile.studyDays) : 0,
      studyDays: profile?.studyDays.length ?? 0,
      isMe: u.id === user.id
    };
  });

  entries.sort(
    (a, b) => b.known - a.known || b.marked - a.marked || b.favourites - a.favourites || a.displayName.localeCompare(b.displayName)
  );

  return NextResponse.json(
    { data: entries.map((entry, index) => ({ rank: index + 1, ...entry })), me: user.id, total: 880 },
    { headers: { "Cache-Control": "no-store" } }
  );
}
